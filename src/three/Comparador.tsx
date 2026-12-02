import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useEscena } from '../store/useEscena';
import { aplicarClipping } from './util/materiales';

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const n = new THREE.Vector3();
const der = new THREE.Vector3();

/**
 * Modo comparador: corte vertical en PANTALLA en la posición del deslizador (`divisor`, 0 = izquierda, 1 = derecha).
 * A la izquierda del corte se ve la Propuesta y a la derecha el Estado Actual:
 * deslizador a la izquierda = 100% Actual, a la derecha = 100% Propuesta.
 * El plano de recorte pasa por la cámara y por la vertical de pantalla `sliderX`, así el corte coincide con la línea dibujada.
 */
export function Comparador() {
  const activo = useEscena((s) => s.estado === 'comparar');
  const planos = useMemo(() => ({ actual: new THREE.Plane(), propuesta: new THREE.Plane() }), []);
  useEffect(() => {
    aplicarClipping('actual', activo ? [planos.actual] : null);
    aplicarClipping('propuesta', activo ? [planos.propuesta] : null);
  }, [activo, planos]);
  useFrame(({ clock, camera }) => {
    if (!activo) return;
    const st = useEscena.getState();
    if (st.enXR) {
      // En el casco no hay deslizador: barrido automático a lo largo de la avenida.
      const x = Math.sin(clock.elapsedTime * 0.25) * 12;
      planos.propuesta.set(n.set(-1, 0, 0), x);
      planos.actual.set(n.set(1, 0, 0), -x);
      return;
    }
    // Margen para que en los extremos se vea 100% una sola escena.
    const ndc = THREE.MathUtils.clamp(st.divisor, 0, 1) * 2.1 - 1.05;
    camera.updateMatrixWorld();
    a.set(ndc, -1, 0.5).unproject(camera).sub(camera.position);
    b.set(ndc, 1, 0.5).unproject(camera).sub(camera.position);
    n.crossVectors(a, b).normalize();
    der.setFromMatrixColumn(camera.matrixWorld, 0);
    if (n.dot(der) < 0) n.negate();
    // Three.js recorta el lado negativo del plano: Actual conserva la derecha, Propuesta la izquierda.
    planos.actual.setFromNormalAndCoplanarPoint(n, camera.position);
    planos.propuesta.setFromNormalAndCoplanarPoint(n.negate(), camera.position);
  });
  return null;
}
