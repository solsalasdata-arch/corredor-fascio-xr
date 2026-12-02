import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import { propuestaConfig } from '../config/propuestaConfig';
import { useEscena } from '../store/useEscena';
import { aplicarClipping } from './util/materiales';
import { FUENTE_EXTRA } from './util/fuentes';

/**
 * Modo comparador: un plano divisor vertical corta la escena.
 * El estado actual queda siempre a la IZQUIERDA de la pantalla y la propuesta a la derecha,
 * sea cual sea el lado desde el que mira la cámara (igual que las etiquetas del deslizador).
 */
export function Comparador() {
  const estado = useEscena((s) => s.estado);
  const activo = estado === 'comparar';
  const planos = useMemo(() => ({ actual: new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), propuesta: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0) }), []);
  const ref = useRef<THREE.Group>(null);
  const rotA = useRef<THREE.Group>(null);
  const rotP = useRef<THREE.Group>(null);
  const lado = useRef(1);
  useEffect(() => {
    aplicarClipping('actual', activo ? [planos.actual] : null);
    aplicarClipping('propuesta', activo ? [planos.propuesta] : null);
  }, [activo, planos]);
  useFrame(({ clock, camera }) => {
    if (!activo) return;
    const st = useEscena.getState();
    // Componente X del vector "derecha" de la cámara: indica hacia qué lado del mundo cae la derecha de la pantalla.
    const rx = camera.matrixWorld.elements[0];
    if (Math.abs(rx) > 0.2) lado.current = rx > 0 ? 1 : -1;
    const sg = lado.current;
    const x = sg * (st.enXR ? Math.sin(clock.elapsedTime * 0.25) * 12 : st.divisor);
    planos.actual.normal.set(-sg, 0, 0);
    planos.actual.constant = sg * x;
    planos.propuesta.normal.set(sg, 0, 0);
    planos.propuesta.constant = -sg * x;
    if (ref.current) ref.current.position.x = x;
    if (rotA.current) rotA.current.position.x = -sg * 5;
    if (rotP.current) rotP.current.position.x = sg * 5;
  });
  const modoRender = useEscena((s) => s.modoRender);
  if (!activo || modoRender) return null;
  const P = propuestaConfig.paletaCampana;
  return (
    <group ref={ref}>
      <mesh position={[0, 4, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[26, 8]} />
        <meshBasicMaterial color={P.primario} transparent opacity={0.035} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Marco del plano de corte */}
      {[0.03, 8].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[0.06, 0.06, 26]} />
          <meshBasicMaterial color={P.primario} toneMapped={false} />
        </mesh>
      ))}
      {[-13, 13].map((z) => (
        <mesh key={z} position={[0, 4, z]}>
          <boxGeometry args={[0.06, 8, 0.06]} />
          <meshBasicMaterial color={P.primario} toneMapped={false} />
        </mesh>
      ))}
      <group ref={rotA}><Billboard position={[0, 7.2, 6]}>
        <Text font={FUENTE_EXTRA} fontSize={0.55} color="#ffffff" outlineWidth={0.03} outlineColor={P.alerta} anchorX="center">ESTADO ACTUAL</Text>
      </Billboard></group>
      <group ref={rotP}><Billboard position={[0, 7.2, 6]}>
        <Text font={FUENTE_EXTRA} fontSize={0.55} color="#ffffff" outlineWidth={0.03} outlineColor={P.primario} anchorX="center">PROPUESTA</Text>
      </Billboard></group>
    </group>
  );
}
