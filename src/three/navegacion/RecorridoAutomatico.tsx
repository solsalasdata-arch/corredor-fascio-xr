import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { propuestaConfig } from '../../config/propuestaConfig';
import { useEscena } from '../../store/useEscena';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Puntos de cámara y de mirada del recorrido cinemático (editables). */
// Recorrido diseñado alrededor de la parada y espejado (x, z) → (−x, −z) hacia la vereda norte.
const espejo = (v: THREE.Vector3, i: number) => (i === 7 ? v : new THREE.Vector3(-v.x, v.y, -v.z));
const CAMARA = [V(-16, 2.2, 2.4), V(-5, 1.9, 2.5), V(7, 2.4, 2.4), V(12, 3.4, 5.8), V(8.5, 1.7, 9.6), V(-2.2, 1.65, 9.6), V(-12, 2.4, 9.4), V(-11, 2.4, -3), V(-18, 11, -10), V(4, 13, -15), V(20, 7, -5)].map(espejo);
const MIRA = [V(0, 1.6, 8.5), V(1, 1.8, 9), V(-1, 1.6, 8.8), V(2, 1.5, 9), V(-1, 1.6, 9.2), V(5, 1.9, 7.6), V(-6, 1.8, 7.6), V(-18, 3.2, -15), V(0, 0.5, 6), V(2, 0.5, 5), V(2, 1.5, 7)].map(espejo);

/** Modo 2: recorrido automático "Modo Stand / Carpa" que alterna Antes / Después solo. */
export function RecorridoAutomatico() {
  const camera = useThree((s) => s.camera);
  const { duracionVueltaSeg, segundosPorEstado } = propuestaConfig.recorridoAutomatico;
  const curvas = useMemo(() => ({
    cam: new THREE.CatmullRomCurve3(CAMARA, true, 'centripetal'),
    mira: new THREE.CatmullRomCurve3(MIRA, true, 'centripetal'),
  }), []);
  const t = useRef(0);
  const ultimoCambio = useRef(0);
  const mirar = useRef(new THREE.Vector3());
  const inicio = useRef<THREE.Vector3 | null>(null);
  useEffect(() => {
    inicio.current = camera.position.clone();
    const st = useEscena.getState();
    if (st.estado === 'comparar') st.setEstado('actual');
    st.setHotspot(null);
  }, [camera]);
  useFrame((_, dtReal) => {
    // Un cuadro lento (pestaña en segundo plano, equipo sin GPU) no hace saltar la cámara por el recorrido.
    const dt = Math.min(dtReal, 0.1);
    t.current += dt;
    const u = (t.current / duracionVueltaSeg) % 1;
    const p = curvas.cam.getPointAt(u);
    const m = curvas.mira.getPointAt(u);
    // Entrada suave desde la posición actual de la cámara
    const k = Math.min(1, t.current / 2.5);
    if (k < 1 && inicio.current) p.lerpVectors(inicio.current, p, k * k * (3 - 2 * k));
    camera.position.copy(p);
    mirar.current.lerp(m, t.current < 0.1 ? 1 : Math.min(1, dt * 3));
    camera.lookAt(mirar.current);
    if (t.current - ultimoCambio.current > segundosPorEstado) {
      ultimoCambio.current = t.current;
      useEscena.getState().alternarEstado();
    }
  });
  return null;
}
