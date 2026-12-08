import * as THREE from 'three';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, RoundedBox, Text } from '@react-three/drei';
import { guiaConfig } from '../../config/guiaConfig';
import { propuestaConfig } from '../../config/propuestaConfig';
import { useEscena } from '../../store/useEscena';
import { alturaPiso } from '../navegacion/waypoints';
import { FUENTE_BOLD, FUENTE_REGULAR } from '../util/fuentes';

const G = guiaConfig;
const A = G.aspecto;
const P = propuestaConfig.paletaCampana;
const paramGuia = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('guia') : null;
const oculto = paramGuia === '0';
/** `?guia=saluda`: congela el saludo (para capturas y piezas gráficas). */
const saludoFijo = paramGuia === 'saluda';

/** Geometrías compartidas (todo el personaje son ~25 mallas simples: liviano para celular y Quest). */
const geo = {
  pierna: new THREE.CapsuleGeometry(0.072, 0.7, 4, 12),
  cadera: new THREE.CapsuleGeometry(0.155, 0.04, 4, 16),
  torso: new THREE.CapsuleGeometry(0.16, 0.32, 6, 18),
  cuello: new THREE.CylinderGeometry(0.048, 0.055, 0.1, 12),
  cabeza: new THREE.SphereGeometry(0.112, 24, 18),
  pelo: new THREE.SphereGeometry(0.119, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
  nuca: new THREE.SphereGeometry(0.117, 20, 12, Math.PI * 1.08, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.4), // media esfera trasera
  oreja: new THREE.SphereGeometry(0.026, 10, 8),
  ojo: new THREE.SphereGeometry(0.0125, 8, 6),
  nariz: new THREE.SphereGeometry(0.02, 10, 8),
  ceja: new THREE.BoxGeometry(0.04, 0.008, 0.01),
  brazo: new THREE.CapsuleGeometry(0.052, 0.22, 4, 12),
  antebrazo: new THREE.CapsuleGeometry(0.043, 0.2, 4, 12),
  mano: new THREE.SphereGeometry(0.048, 12, 10),
  pin: new THREE.CylinderGeometry(0.026, 0.026, 0.01, 16),
  aro: new THREE.TorusGeometry(0.03, 0.004, 6, 20),
};

function useMateriales() {
  return useMemo(() => ({
    piel: new THREE.MeshStandardMaterial({ color: A.piel, roughness: 0.75 }),
    pelo: new THREE.MeshStandardMaterial({ color: A.pelo, roughness: 0.9 }),
    camisa: new THREE.MeshStandardMaterial({ color: A.camisa, roughness: 0.85 }),
    pantalon: new THREE.MeshStandardMaterial({ color: A.pantalon, roughness: 0.8 }),
    zapatos: new THREE.MeshStandardMaterial({ color: A.zapatos, roughness: 0.45, metalness: 0.1 }),
    ojo: new THREE.MeshStandardMaterial({ color: '#1b1716', roughness: 0.3 }),
    pin: new THREE.MeshStandardMaterial({ color: A.distintivo, roughness: 0.4, metalness: 0.2 }),
    aro: new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.3, metalness: 0.6 }),
  }), []);
}

const suave = (t: number) => t * t * (3 - 2 * t);
/** Duración del saludo con la mano (s). */
const DUR = 3.3;

/** Brazo con hombro y codo articulados. `lado` = +1 izquierdo del personaje (+X local), −1 derecho. */
function Brazo({ lado, m, hombro, codo }: { lado: 1 | -1; m: ReturnType<typeof useMateriales>; hombro: React.RefObject<THREE.Group | null>; codo: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={hombro} position={[0.215 * lado, 1.46, 0]} rotation={[0, 0, 0.09 * lado]}>
      <mesh geometry={geo.brazo} material={m.camisa} position={[0, -0.14, 0]} castShadow />
      <group ref={codo} position={[0, -0.29, 0]}>
        {/* Mangas arremangadas: antebrazo a la vista */}
        <mesh geometry={geo.antebrazo} material={m.piel} position={[0, -0.12, 0]} castShadow />
        <mesh geometry={geo.mano} material={m.piel} position={[0, -0.27, 0.005]} scale={[0.85, 1.1, 0.6]} castShadow />
      </group>
    </group>
  );
}

/**
 * Personaje guía estilizado junto a la parada del Ascensor Urbano 2.
 * Respira, gira la cabeza hacia quien mira y saluda con la mano cada tanto; al tocarlo muestra un globo.
 */
export function Guia() {
  const estado = useEscena((s) => s.estado);
  const modoRender = useEscena((s) => s.modoRender);
  const vistaTecnica = useEscena((s) => s.vistaTecnica);
  const m = useMateriales();
  const [globo, setGlobo] = useState(false);
  const [hover, setHover] = useState(false);

  const raiz = useRef<THREE.Group>(null);
  const cuerpo = useRef<THREE.Group>(null);
  const pecho = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const hombroI = useRef<THREE.Group>(null);
  const codoI = useRef<THREE.Group>(null);
  const hombroD = useRef<THREE.Group>(null);
  const codoD = useRef<THREE.Group>(null);
  const saludo = useRef({ inicio: -100, pedido: false });
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const escala = A.altura / 1.82;
  const y = alturaPiso(G.posicion.x, G.posicion.z, estado);
  const yaw = Math.atan2(G.mirarHacia.x - G.posicion.x, G.mirarHacia.z - G.posicion.z);

  // El globo se cierra solo a los 12 s
  useEffect(() => {
    if (!globo) return;
    const t = setTimeout(() => setGlobo(false), 12000);
    return () => clearTimeout(t);
  }, [globo]);

  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime;
    if (!raiz.current) return;
    // Saludo periódico (o al tocarlo)
    if (saludo.current.pedido || t - saludo.current.inicio > G.saludarCada + DUR) {
      if (!saludo.current.pedido || t - saludo.current.inicio > DUR) saludo.current.inicio = t;
      saludo.current.pedido = false;
    }
    const ts = t - saludo.current.inicio;
    const w = saludoFijo ? 1 : ts < 0.5 ? suave(ts / 0.5) : ts < DUR - 0.5 ? 1 : ts < DUR ? 1 - suave((ts - DUR + 0.5) / 0.5) : 0;

    // Respiración y balanceo leve del peso
    if (pecho.current) pecho.current.scale.set(1 + Math.sin(t * 1.7) * 0.008, 1 + Math.sin(t * 1.7) * 0.012, 1);
    if (cuerpo.current) {
      cuerpo.current.rotation.z = Math.sin(t * 0.45) * 0.018;
      cuerpo.current.position.x = Math.sin(t * 0.45) * 0.012;
    }

    // Brazo derecho (−X): baja al costado o sube saludando
    if (hombroD.current && codoD.current) {
      const ola = Math.sin(ts * 9) * 0.38;
      hombroD.current.rotation.set(-0.15 * w, 0, -0.09 - 2.45 * w);
      codoD.current.rotation.set(0, 0, (-0.55 + ola) * w - 0.06);
    }
    // Brazo izquierdo: quieto con un leve vaivén
    if (hombroI.current && codoI.current) {
      hombroI.current.rotation.set(Math.sin(t * 0.9) * 0.02, 0, 0.09 + Math.sin(t * 1.7) * 0.012);
      codoI.current.rotation.set(-0.12, 0, 0.05);
    }

    // La cabeza busca la cámara (con tope para que no gire como un búho)
    if (cabeza.current) {
      tmp.copy(camera.getWorldPosition(tmp));
      raiz.current.worldToLocal(tmp);
      tmp.y -= 1.7;
      const yawC = THREE.MathUtils.clamp(Math.atan2(tmp.x, tmp.z), -0.85, 0.85);
      const pitchC = THREE.MathUtils.clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -0.35, 0.25);
      const frente = Math.abs(Math.atan2(tmp.x, tmp.z)) < 1.9; // si la cámara queda atrás, mira al frente
      const k = 1 - Math.exp(-4 * Math.min(0.1, dt));
      cabeza.current.rotation.y += ((frente ? yawC : 0) - cabeza.current.rotation.y) * k;
      cabeza.current.rotation.x += ((frente ? pitchC : 0) + Math.sin(t * 1.1) * 0.015 - cabeza.current.rotation.x) * k;
    }
  });

  if (!G.activo || oculto || modoRender || vistaTecnica) return null;

  const tocar = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setGlobo((g) => !g);
    saludo.current.pedido = true; // saluda en el próximo cuadro (si no estaba saludando ya)
  };

  return (
    <group ref={raiz} name="guia" position={[G.posicion.x, y, G.posicion.z]} rotation={[0, yaw, 0]} userData={{ noExportarAR: true }}>
      <group
        scale={escala}
        onClick={tocar}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        <group ref={cuerpo}>
          {/* Piernas y zapatos */}
          {([1, -1] as const).map((l) => (
            <group key={l} position={[0.095 * l, 0, 0]}>
              <mesh geometry={geo.pierna} material={m.pantalon} position={[0, 0.5, 0]} castShadow />
              <RoundedBox args={[0.12, 0.08, 0.27]} radius={0.035} smoothness={2} material={m.zapatos} position={[0, 0.04, 0.04]} castShadow />
            </group>
          ))}
          <mesh geometry={geo.cadera} material={m.pantalon} position={[0, 0.96, 0]} scale={[1.06, 1, 0.76]} castShadow />
          {/* Torso */}
          <group ref={pecho} position={[0, 0.95, 0]}>
            <mesh geometry={geo.torso} material={m.camisa} position={[0, 0.27, 0]} scale={[1.18, 1.04, 0.74]} castShadow />
            {/* Distintivo de campaña */}
            <mesh geometry={geo.pin} material={m.pin} position={[0.09, 0.45, 0.118]} rotation={[Math.PI / 2 - 0.15, 0, 0]} />
          </group>
          <mesh geometry={geo.cuello} material={m.piel} position={[0, 1.56, 0]} castShadow />
          {/* Cabeza */}
          <group ref={cabeza} position={[0, 1.6, 0]}>
            <group position={[0, 0.1, 0]}>
              <mesh geometry={geo.cabeza} material={m.piel} scale={[0.92, 1.1, 0.98]} castShadow />
              <mesh geometry={geo.pelo} material={m.pelo} position={[0, 0.012, -0.006]} scale={[0.95, 1.08, 1.02]} rotation={[-0.25, 0, 0]} castShadow />
              <mesh geometry={geo.nuca} material={m.pelo} position={[0, 0, -0.004]} scale={[0.96, 1.08, 1.02]} />
              {([1, -1] as const).map((l) => (
                <group key={l}>
                  <mesh geometry={geo.oreja} material={m.piel} position={[0.1 * l, -0.005, -0.005]} scale={[0.5, 1, 0.8]} />
                  <mesh geometry={geo.ojo} material={m.ojo} position={[0.038 * l, 0.012, 0.1]} />
                  <mesh geometry={geo.ceja} material={m.pelo} position={[0.04 * l, 0.042, 0.1]} rotation={[0, 0, -0.12 * l]} />
                  {A.anteojos && <mesh geometry={geo.aro} material={m.aro} position={[0.04 * l, 0.012, 0.108]} />}
                </group>
              ))}
              <mesh geometry={geo.nariz} material={m.piel} position={[0, -0.012, 0.108]} scale={[0.8, 1.1, 1]} />
            </group>
          </group>
          <Brazo lado={1} m={m} hombro={hombroI} codo={codoI} />
          <Brazo lado={-1} m={m} hombro={hombroD} codo={codoD} />
        </group>
      </group>

      {/* Cartel con el nombre (y globo al tocarlo) */}
      <Billboard position={[0, A.altura + 0.32, 0]}>
        {globo ? (
          <group onClick={tocar} position={[0, 0.28, 0]}>
            <mesh renderOrder={20}>
              <planeGeometry args={[1.5, 0.66]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.96} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.32, 0.001]} renderOrder={21}>
              <planeGeometry args={[1.5, 0.035]} />
              <meshBasicMaterial color={P.primario} toneMapped={false} />
            </mesh>
            <mesh position={[-0.25, -0.33, -0.001]} rotation={[0, 0, Math.PI / 4]} renderOrder={20}>
              <planeGeometry args={[0.1, 0.1]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.96} toneMapped={false} />
            </mesh>
            <Text font={FUENTE_BOLD} fontSize={0.075} color={P.oscuro} anchorX="left" anchorY="top" position={[-0.68, 0.26, 0.01]} renderOrder={22}>
              {G.nombre}
            </Text>
            <Text font={FUENTE_REGULAR} fontSize={0.058} maxWidth={1.36} lineHeight={1.3} color="#24344d" anchorX="left" anchorY="top" position={[-0.68, 0.15, 0.01]} renderOrder={22}>
              {G.saludo}
            </Text>
            <Text font={FUENTE_REGULAR} fontSize={0.04} color="#7a8797" anchorX="right" anchorY="bottom" position={[0.7, -0.3, 0.01]} renderOrder={22}>
              {G.pie}
            </Text>
          </group>
        ) : (
          <group onClick={tocar} scale={hover ? 1.08 : 1}>
            <mesh renderOrder={20}>
              <planeGeometry args={[0.95, 0.2]} />
              <meshBasicMaterial color={P.oscuro} transparent opacity={0.88} toneMapped={false} />
            </mesh>
            <mesh position={[-0.475 + 0.012, 0, 0.001]} renderOrder={21}>
              <planeGeometry args={[0.024, 0.2]} />
              <meshBasicMaterial color={P.secundario} toneMapped={false} />
            </mesh>
            <Text font={FUENTE_BOLD} fontSize={0.075} color="#ffffff" anchorX="center" anchorY="middle" position={[0, 0.035, 0.01]} renderOrder={22}>
              {G.nombre}
            </Text>
            <Text font={FUENTE_REGULAR} fontSize={0.037} color="#cfe3f3" anchorX="center" anchorY="middle" position={[0, -0.048, 0.01]} renderOrder={22}>
              {G.rol}
            </Text>
          </group>
        )}
      </Billboard>
    </group>
  );
}
