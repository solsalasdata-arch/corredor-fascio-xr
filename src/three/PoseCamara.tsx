import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { publicarPoseCamara } from './util/poseCamara';

const dir = new THREE.Vector3();

export function PoseCamara() {
  const ultimo = useRef(-Infinity);
  useFrame(({ camera }) => {
    const ahora = performance.now();
    if (ahora - ultimo.current < 150) return;
    ultimo.current = ahora;
    camera.getWorldDirection(dir);
    const l = Math.hypot(dir.x, dir.z) || 1;
    publicarPoseCamara(camera.position.x, camera.position.z, dir.x / l, dir.z / l);
  });
  return null;
}
