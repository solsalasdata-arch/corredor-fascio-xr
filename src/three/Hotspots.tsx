import * as THREE from 'three';
import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import { propuestaConfig, type Vec3 } from '../config/propuestaConfig';
import { muestraActual, muestraPropuesta, useEscena, type HotspotActivo } from '../store/useEscena';
import { FUENTE_BOLD, FUENTE_REGULAR } from './util/fuentes';

const P = propuestaConfig.paletaCampana;

function Hotspot({ posicion, color, simbolo, activo, onSelect }: { posicion: Vec3; color: string; simbolo: string; activo: boolean; onSelect: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const raiz = useRef<THREE.Group>(null);
  const wp = useMemo(() => new THREE.Vector3(...posicion), [posicion]);
  const [hover, setHover] = useState(false);
  const s = hover || activo ? 1.25 : 1;
  const mats = useMemo(() => ({
    disco: new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false }),
    anillo: new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, opacity: 0.9, toneMapped: false }),
    halo: new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.35, toneMapped: false }),
  }), [color]);
  useFrame(({ clock, camera }) => {
    // Tamaño aproximadamente constante en pantalla (ni gigante de cerca ni invisible de lejos)
    const d = camera.position.distanceTo(wp);
    if (raiz.current) raiz.current.scale.setScalar(THREE.MathUtils.clamp(d * 0.055, 0.22, 2.2) * s);
    const k = (clock.elapsedTime * 0.8) % 1;
    if (ref.current) {
      ref.current.scale.setScalar(1 + k * 1.2);
      mats.halo.opacity = 0.45 * (1 - k);
    }
  });
    return (
    <Billboard position={posicion} renderOrder={10}>
      <group
        ref={raiz}
        onClick={(e) => { e.stopPropagation(); onSelect(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        <mesh material={mats.anillo} renderOrder={11}><circleGeometry args={[0.3, 32]} /></mesh>
        <mesh material={mats.disco} position={[0, 0, 0.001]} renderOrder={12}><circleGeometry args={[0.25, 32]} /></mesh>
        <group ref={ref}><mesh material={mats.halo} renderOrder={10}><ringGeometry args={[0.3, 0.38, 32]} /></mesh></group>
        <Text font={FUENTE_BOLD} fontSize={0.3} color="#ffffff" anchorX="center" anchorY="middle" position={[0, 0.01, 0.01]} renderOrder={13} material-depthTest={false} material-toneMapped={false}>
          {simbolo}
        </Text>
      </group>
    </Billboard>
  );
}

/** Tarjeta 3D para VR (en web se usa la tarjeta HTML). */
function TarjetaVR({ h }: { h: HotspotActivo }) {
  const setHotspot = useEscena((s) => s.setHotspot);
  const datos = h.tipo === 'beneficio'
    ? (() => { const b = propuestaConfig.beneficios.find((x) => x.id === h.id)!; return { titulo: b.titulo, texto: b.beneficio, pos: b.posicion }; })()
    : (() => { const p = propuestaConfig.problemasEstadoActual.find((x) => x.id === h.id)!; return { titulo: p.titulo, texto: p.descripcion, pos: p.posicion }; })();
  const color = h.tipo === 'beneficio' ? P.primario : P.alerta;
  return (
    <Billboard position={[datos.pos[0], datos.pos[1] + 0.95, datos.pos[2]]}>
      <mesh onClick={(e) => { e.stopPropagation(); setHotspot(null); }} renderOrder={20}>
        <planeGeometry args={[2.2, 1.15]} />
        <meshBasicMaterial color={P.oscuro} transparent opacity={0.92} depthTest={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.54, 0.001]} renderOrder={21}>
        <planeGeometry args={[2.2, 0.07]} />
        <meshBasicMaterial color={color} depthTest={false} toneMapped={false} />
      </mesh>
      <Text font={FUENTE_BOLD} fontSize={0.12} maxWidth={2} color="#fff" anchorX="left" anchorY="top" position={[-1.0, 0.42, 0.01]} renderOrder={22} material-depthTest={false}>
        {datos.titulo}
      </Text>
      <Text font={FUENTE_REGULAR} fontSize={0.085} maxWidth={2} lineHeight={1.3} color="#dfe7f1" anchorX="left" anchorY="top" position={[-1.0, 0.22, 0.01]} renderOrder={22} material-depthTest={false}>
        {datos.texto}
      </Text>
      <Text font={FUENTE_REGULAR} fontSize={0.06} color="#9fb3c8" anchorX="right" anchorY="bottom" position={[1.0, -0.5, 0.01]} renderOrder={22} material-depthTest={false}>
        (tocar para cerrar)
      </Text>
    </Billboard>
  );
}

/** Puntos interactivos sobre cada mejora (y sobre los problemas del estado actual). */
export function Hotspots() {
  const estado = useEscena((s) => s.estado);
  const modulos = useEscena((s) => s.modulos);
  const hotspot = useEscena((s) => s.hotspot);
  const setHotspot = useEscena((s) => s.setHotspot);
  const enXR = useEscena((s) => s.enXR);
  const vistaTecnica = useEscena((s) => s.vistaTecnica);
  const modoRender = useEscena((s) => s.modoRender);
  if (modoRender) return null;
  const visibles = propuestaConfig.beneficios
    .map((b, i) => ({ b, n: i + 1 }))
    .filter(({ b }) => b.modulos.length === 0 || b.modulos.some((k) => modulos[k]));
  return (
    <group name="hotspots">
      {muestraPropuesta(estado) && !vistaTecnica && visibles.map(({ b, n }) => (
        <Hotspot key={b.id} posicion={b.posicion} color={P.primario} simbolo={String(n)}
          activo={hotspot?.id === b.id} onSelect={() => setHotspot({ tipo: 'beneficio', id: b.id })} />
      ))}
      {muestraActual(estado) && !vistaTecnica && propuestaConfig.problemasEstadoActual.map((p) => (
        <Hotspot key={p.id} posicion={p.posicion} color={P.alerta} simbolo="!"
          activo={hotspot?.id === p.id} onSelect={() => setHotspot({ tipo: 'problema', id: p.id })} />
      ))}
      {enXR && hotspot && <TarjetaVR h={hotspot} />}
    </group>
  );
}
