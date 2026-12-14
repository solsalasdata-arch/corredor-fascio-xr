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
// Apagado por defecto (`activo: false`): `?guia=1`, `?guia=saluda` o `?guia=retrato` lo muestran igual; `?guia=0` lo oculta siempre.
const oculto = paramGuia === '0';
const forzado = paramGuia !== null && paramGuia !== '0';
/** `?guia=saluda`: congela el saludo (para capturas y piezas gráficas). */
const saludoFijo = paramGuia === 'saluda';
/** `?guia=retrato`: cámara frente a la cara (para revisar el parecido). */
const retrato = paramGuia === 'retrato';

/** Geometrías compartidas (~45 mallas simples, sin texturas: liviano para celular y Quest). */
const geo = {
  pierna: new THREE.CapsuleGeometry(0.064, 0.74, 4, 12),
  cadera: new THREE.CapsuleGeometry(0.15, 0.04, 4, 16),
  torso: new THREE.CapsuleGeometry(0.155, 0.34, 6, 18),
  cuello: new THREE.CylinderGeometry(0.046, 0.054, 0.12, 12),
  cabeza: new THREE.SphereGeometry(0.11, 28, 20),
  /** Barba: mitad inferior y delantera de la cabeza, un poco más grande. */
  barba: new THREE.SphereGeometry(0.1125, 28, 12, 0, Math.PI, Math.PI * 0.5, Math.PI * 0.42),
  pelo: new THREE.SphereGeometry(0.116, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.4),
  nuca: new THREE.SphereGeometry(0.114, 20, 12, Math.PI * 1.08, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.36),
  copete: new THREE.SphereGeometry(0.105, 20, 12),
  mechon: new THREE.SphereGeometry(0.042, 10, 8),
  oreja: new THREE.SphereGeometry(0.025, 10, 8),
  ojo: new THREE.SphereGeometry(0.0135, 10, 8),
  iris: new THREE.SphereGeometry(0.0078, 10, 8),
  pupila: new THREE.SphereGeometry(0.0036, 8, 6),
  nariz: new THREE.SphereGeometry(0.02, 10, 8),
  boca: new THREE.TorusGeometry(0.022, 0.0032, 6, 14, Math.PI * 0.6),
  ceja: new THREE.BoxGeometry(0.046, 0.011, 0.012),
  manga: new THREE.CapsuleGeometry(0.06, 0.08, 4, 14),
  brazo: new THREE.CapsuleGeometry(0.045, 0.22, 4, 12),
  antebrazo: new THREE.CapsuleGeometry(0.041, 0.2, 4, 12),
  mano: new THREE.SphereGeometry(0.047, 12, 10),
  pulsera: new THREE.TorusGeometry(0.043, 0.0055, 6, 18),
  malla: new THREE.TorusGeometry(0.044, 0.009, 6, 18),
  esfera: new THREE.CylinderGeometry(0.019, 0.019, 0.012, 14),
  aro: new THREE.TorusGeometry(0.03, 0.004, 6, 20),
};

function useMateriales() {
  return useMemo(() => ({
    piel: new THREE.MeshStandardMaterial({ color: A.piel, roughness: 0.72 }),
    pelo: new THREE.MeshStandardMaterial({ color: A.pelo, roughness: 0.95 }),
    barba: new THREE.MeshStandardMaterial({ color: A.barba, map: texBarba(), roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }),
    remera: new THREE.MeshStandardMaterial({ color: A.remera, roughness: 0.95 }),
    jean: new THREE.MeshStandardMaterial({ color: A.jean, roughness: 0.9 }),
    zapatillas: new THREE.MeshStandardMaterial({ color: A.zapatillas, roughness: 0.7 }),
    suela: new THREE.MeshStandardMaterial({ color: A.suela, roughness: 0.8 }),
    blanco: new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.4 }),
    iris: new THREE.MeshStandardMaterial({ color: A.ojos, roughness: 0.3 }),
    pupila: new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.3 }),
    boca: new THREE.MeshStandardMaterial({ color: '#a8675c', roughness: 0.8 }),
    pulsera: new THREE.MeshStandardMaterial({ color: A.pulsera, roughness: 0.8 }),
    reloj: new THREE.MeshStandardMaterial({ color: A.reloj, roughness: 0.35, metalness: 0.3 }),
    aro: new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.3, metalness: 0.6 }),
  }), []);
}

/** Mechones del copete: pelo corto con volumen arriba, peinado hacia atrás y algo despeinado. */
const MECHONES: [number, number, number, number][] = [
  [-0.035, 0.115, 0.045, 1], [0.03, 0.118, 0.04, 1.05], [0.0, 0.128, 0.0, 1.1], [-0.06, 0.1, 0.0, 0.9], [0.062, 0.1, -0.005, 0.9],
];

/** Textura de barba de pocos días: densa en mentón y bigote, se desvanece hacia los pómulos, con grano. */
function texBarba() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const x = c.getContext('2d')!;
  const img = x.createImageData(128, 64);
  for (let j = 0; j < 64; j++) {
    const v = 1 - j / 63; // 1 = borde superior (pómulos), 0 = abajo (mentón)
    const base = Math.min(1, Math.max(0, (0.85 - v) / 0.45));
    for (let i = 0; i < 128; i++) {
      const u = i / 127; // 0..1 de un costado al otro (0,5 = centro de la cara)
      const lados = 1 - Math.max(0, Math.abs(u - 0.5) - 0.38) / 0.12; // se apaga atrás de la mandíbula
      const a = base * Math.max(0, lados) * (0.55 + Math.random() * 0.45);
      const k = (j * 128 + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
      img.data[k + 3] = Math.round(a * 255);
    }
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const suave = (t: number) => t * t * (3 - 2 * t);
/** Duración del saludo con la mano (s). */
const DUR = 3.3;

/** Brazo con hombro y codo articulados. `lado` = +1 izquierdo del personaje (+X local), −1 derecho. */
function Brazo({ lado, m, hombro, codo }: { lado: 1 | -1; m: ReturnType<typeof useMateriales>; hombro: React.RefObject<THREE.Group | null>; codo: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={hombro} position={[0.205 * lado, 1.47, 0]} rotation={[0, 0, 0.09 * lado]}>
      {/* Manga corta de la remera y brazo */}
      <mesh geometry={geo.manga} material={m.remera} position={[0, -0.055, 0]} scale={[1, 1, 0.92]} castShadow />
      <mesh geometry={geo.brazo} material={m.piel} position={[0, -0.15, 0]} castShadow />
      <group ref={codo} position={[0, -0.29, 0]}>
        <mesh geometry={geo.antebrazo} material={m.piel} position={[0, -0.12, 0]} castShadow />
        {lado === -1
          ? <mesh geometry={geo.pulsera} material={m.pulsera} position={[0, -0.215, 0]} rotation={[Math.PI / 2, 0, 0]} />
          : <group position={[0, -0.21, 0]}>
              <mesh geometry={geo.malla} material={m.reloj} rotation={[Math.PI / 2, 0, 0]} />
              <mesh geometry={geo.esfera} material={m.reloj} position={[0.045, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
            </group>}
        <mesh geometry={geo.mano} material={m.piel} position={[0, -0.27, 0.005]} scale={[0.82, 1.12, 0.58]} castShadow />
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

    if (retrato) {
      const c = raiz.current.localToWorld(tmp.set(0.45, A.altura - 0.1, 1.55));
      camera.position.copy(c);
      camera.lookAt(raiz.current.localToWorld(tmp.set(0, A.altura - 0.2, 0)));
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

  if ((!G.activo && !forzado) || oculto || modoRender || vistaTecnica) return null;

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
          {/* Jean largo y zapatillas */}
          {([1, -1] as const).map((l) => (
            <group key={l} position={[0.09 * l, 0, 0]}>
              <mesh geometry={geo.pierna} material={m.jean} position={[0, 0.51, 0]} castShadow />
              <RoundedBox args={[0.11, 0.075, 0.26]} radius={0.033} smoothness={2} material={m.zapatillas} position={[0, 0.06, 0.035]} castShadow />
              <RoundedBox args={[0.118, 0.032, 0.28]} radius={0.014} smoothness={2} material={m.suela} position={[0, 0.016, 0.04]} castShadow />
            </group>
          ))}
          <mesh geometry={geo.cadera} material={m.jean} position={[0, 0.94, 0]} scale={[0.92, 0.9, 0.68]} castShadow />
          {/* Remera */}
          <group ref={pecho} position={[0, 0.95, 0]}>
            <mesh geometry={geo.torso} material={m.remera} position={[0, 0.25, 0]} scale={[1.1, 1.1, 0.7]} castShadow />
          </group>
          <mesh geometry={geo.cuello} material={m.piel} position={[0, 1.57, 0]} castShadow />
          {/* Cabeza: cara alargada, mandíbula marcada, barba corta, ojos celestes, copete con volumen */}
          <group ref={cabeza} position={[0, 1.61, 0]}>
            <group position={[0, 0.11, 0]}>
              <mesh geometry={geo.cabeza} material={m.piel} scale={[0.86, 1.17, 0.97]} castShadow />
              <mesh geometry={geo.barba} material={m.barba} scale={[0.87, 1.17, 0.98]} renderOrder={1} />
              <mesh geometry={geo.pelo} material={m.pelo} position={[0, 0.006, -0.004]} scale={[0.9, 1.15, 1.0]} rotation={[-0.32, 0, 0]} castShadow />
              <mesh geometry={geo.nuca} material={m.pelo} position={[0, 0, -0.003]} scale={[0.9, 1.15, 1.0]} />
              <mesh geometry={geo.copete} material={m.pelo} position={[0, 0.084, 0.006]} scale={[0.92, 0.6, 1.04]} rotation={[-0.2, 0, 0]} castShadow />
              {MECHONES.map(([x, yy, z, s], i) => (
                <mesh key={i} geometry={geo.mechon} material={m.pelo} position={[x, yy, z]} scale={[0.75 * s, 0.38 * s, 1.35 * s]} rotation={[-0.35, (i - 2) * 0.12, 0.15 * (i % 2 ? 1 : -1)]} />
              ))}
              {([1, -1] as const).map((l) => (
                <group key={l}>
                  <mesh geometry={geo.oreja} material={m.piel} position={[0.094 * l, -0.008, -0.006]} scale={[0.5, 1.05, 0.8]} />
                  <mesh geometry={geo.ojo} material={m.blanco} position={[0.036 * l, 0.014, 0.093]} scale={[1, 0.72, 0.6]} />
                  <mesh geometry={geo.iris} material={m.iris} position={[0.036 * l, 0.014, 0.1]} scale={[1, 1, 0.5]} />
                  <mesh geometry={geo.pupila} material={m.pupila} position={[0.036 * l, 0.014, 0.1035]} scale={[1, 1, 0.5]} />
                  <mesh geometry={geo.ceja} material={m.pelo} position={[0.038 * l, 0.038, 0.096]} rotation={[0.15, 0.25 * l, -0.04 * l]} />
                  {A.anteojos && <mesh geometry={geo.aro} material={m.aro} position={[0.036 * l, 0.014, 0.106]} />}
                </group>
              ))}
              <mesh geometry={geo.nariz} material={m.piel} position={[0, -0.016, 0.104]} scale={[0.75, 1.35, 1]} />
              <mesh geometry={geo.boca} material={m.boca} position={[0, -0.05, 0.098]} rotation={[0.2, 0, Math.PI + Math.PI * 0.2]} />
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
