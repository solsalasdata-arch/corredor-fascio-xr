import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/** Posición/rumbo de la cámara en planta, leídos por el minimapa CAD (fuera del Canvas). */
export const poseCamara = { x: 0, z: 0, dx: 0, dz: -1 };
const dir = new THREE.Vector3();

export function PoseCamara() {
  useFrame(({ camera }) => {
    camera.getWorldDirection(dir);
    const l = Math.hypot(dir.x, dir.z) || 1;
    poseCamara.x = camera.position.x;
    poseCamara.z = camera.position.z;
    poseCamara.dx = dir.x / l;
    poseCamara.dz = dir.z / l;
  });
  return null;
}
