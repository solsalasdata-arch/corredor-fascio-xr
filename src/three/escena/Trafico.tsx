import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MEDIO_LARGO, Z_CARRIL_CENTRAL, Z_CARRIL_SUR } from '../../config/trazado';
import { Auto } from './Vehiculos';

interface Vehiculo { z: number; dir: 1 | -1; v: number; x0: number; pintura: number }

const ZC = Z_CARRIL_CENTRAL, ZS = Z_CARRIL_SUR;
/**
 * Tránsito particular en los 2 carriles generales (central y sur); misma velocidad por carril para no superponerse.
 * Los colectivos NO circulan acá: van solo por el carril exclusivo junto a las paradas (ver BusEnParada).
 */
const VEHICULOS: Vehiculo[] = [
  { z: ZC, dir: -1, v: 11, x0: 0, pintura: 0 },
  { z: ZC, dir: -1, v: 11, x0: 70, pintura: 3 },
  { z: ZC, dir: -1, v: 11, x0: 150, pintura: 1 },
  { z: ZS, dir: -1, v: 9, x0: 120, pintura: 4 },
  { z: ZS, dir: -1, v: 9, x0: 10, pintura: 2 },
  { z: ZS, dir: -1, v: 9, x0: 50, pintura: 5 },
  { z: ZS, dir: -1, v: 9, x0: 190, pintura: 1 },
];

/** Tránsito general que circula en ambos estados. */
export function Trafico() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const L = 2 * MEDIO_LARGO + 20;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    VEHICULOS.forEach((v, i) => {
      const g = refs.current[i];
      if (!g) return;
      const d = (((v.x0 + v.v * t) % L) + L) % L;
      g.position.x = v.dir > 0 ? -L / 2 + d : L / 2 - d;
    });
  });
  return (
    <group name="trafico">
      {VEHICULOS.map((v, i) => (
        <Auto key={i} ref={(g) => { refs.current[i] = g; }} position={[0, 0, v.z]} rotation={[0, v.dir > 0 ? 0 : Math.PI, 0]} pintura={v.pintura} />
      ))}
    </group>
  );
}
