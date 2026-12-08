import * as THREE from 'three';
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useEscena } from '../store/useEscena';

/** FOV vertical de diseño (pantallas horizontales). */
export const FOV_BASE = 55;

/**
 * En pantallas verticales (celular) un FOV vertical fijo deja un campo horizontal muy angosto y la
 * parada, el Ascensor o el corredor quedan cortados a los costados. Acá se abre el FOV vertical para
 * conservar un ancho de vista similar al de una pantalla 4:3, con tope para no deformar la imagen.
 */
export function FovAdaptable() {
  const camara = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const ancho = useThree((s) => s.size.width);
  const alto = useThree((s) => s.size.height);
  const enXR = useEscena((s) => s.enXR);
  useEffect(() => {
    if (enXR || !(camara as THREE.PerspectiveCamera).isPerspectiveCamera) return;
    const aspecto = ancho / Math.max(1, alto);
    const ref = 4 / 3;
    let fov = FOV_BASE;
    if (aspecto < ref) {
      const t = Math.tan(THREE.MathUtils.degToRad(FOV_BASE / 2)) * (ref / aspecto);
      fov = Math.min(82, THREE.MathUtils.radToDeg(2 * Math.atan(t)));
    }
    if (Math.abs(camara.fov - fov) > 0.01) {
      camara.fov = fov;
      camara.updateProjectionMatrix();
    }
  }, [camara, ancho, alto, enXR]);
  return null;
}
