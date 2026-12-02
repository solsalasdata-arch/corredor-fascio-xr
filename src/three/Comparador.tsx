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
 * Lado +X = estado actual, lado -X = propuesta (vista desde la calle: izquierda/derecha).
 */
export function Comparador() {
  const estado = useEscena((s) => s.estado);
  const activo = estado === 'comparar';
  const planos = useMemo(() => ({ actual: new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), propuesta: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0) }), []);
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    aplicarClipping('actual', activo ? [planos.actual] : null);
    aplicarClipping('propuesta', activo ? [planos.propuesta] : null);
  }, [activo, planos]);
  useFrame(({ clock }) => {
    if (!activo) return;
    const st = useEscena.getState();
    const x = st.enXR ? Math.sin(clock.elapsedTime * 0.25) * 12 : st.divisor;
    planos.actual.constant = -x;
    planos.propuesta.constant = x;
    if (ref.current) ref.current.position.x = x;
  });
  const modoRender = useEscena((s) => s.modoRender);
  if (!activo || modoRender) return null;
  const P = propuestaConfig.paletaCampana;
  return (
    <group ref={ref}>
      <mesh position={[0, 4, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[26, 8]} />
        <meshBasicMaterial color={P.secundario} transparent opacity={0.035} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Marco del plano de corte */}
      {[0.03, 8].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[0.06, 0.06, 26]} />
          <meshBasicMaterial color={P.secundario} toneMapped={false} />
        </mesh>
      ))}
      {[-13, 13].map((z) => (
        <mesh key={z} position={[0, 4, z]}>
          <boxGeometry args={[0.06, 8, 0.06]} />
          <meshBasicMaterial color={P.secundario} toneMapped={false} />
        </mesh>
      ))}
      <Billboard position={[5, 7.2, 6]}>
        <Text font={FUENTE_EXTRA} fontSize={0.55} color="#ffffff" outlineWidth={0.03} outlineColor={P.alerta} anchorX="center">ESTADO ACTUAL</Text>
      </Billboard>
      <Billboard position={[-5, 7.2, 6]}>
        <Text font={FUENTE_EXTRA} fontSize={0.55} color="#ffffff" outlineWidth={0.03} outlineColor={P.primario} anchorX="center">PROPUESTA</Text>
      </Billboard>
    </group>
  );
}
