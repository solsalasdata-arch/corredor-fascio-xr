import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MEDIO_LARGO, T } from '../../config/trazado';
import { Auto, Colectivo } from './Elementos';

interface Vehiculo { z: number; dir: 1 | -1; v: number; x0: number; tipo: 'auto' | 'bus'; pintura: number }

const C = T.anchoCarril;
const VEHICULOS: Vehiculo[] = [
  { z: -C / 2, dir: -1, v: 11, x0: 0, tipo: 'auto', pintura: 0 },
  { z: -C / 2, dir: -1, v: 11, x0: 70, tipo: 'auto', pintura: 3 },
  { z: -C / 2, dir: -1, v: 11, x0: 150, tipo: 'auto', pintura: 1 },
  { z: -1.5 * C, dir: -1, v: 8, x0: 30, tipo: 'bus', pintura: 0 },
  { z: -1.5 * C, dir: -1, v: 9, x0: 120, tipo: 'auto', pintura: 4 },
  { z: C / 2, dir: -1, v: 10, x0: 10, tipo: 'auto', pintura: 2 },
  { z: C / 2, dir: -1, v: 10, x0: 85, tipo: 'auto', pintura: 5 },
  { z: C / 2, dir: -1, v: 10, x0: 160, tipo: 'auto', pintura: 1 },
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
      {VEHICULOS.map((v, i) =>
        v.tipo === 'bus' ? (
          <Colectivo key={i} ref={(g) => { refs.current[i] = g; }} position={[0, 0, v.z]} rotation={[0, v.dir > 0 ? 0 : Math.PI, 0]} linea="4" destino="XIBI XIBI · CENTRO" color="#0A6CC2" />
        ) : (
          <Auto key={i} ref={(g) => { refs.current[i] = g; }} position={[0, 0, v.z]} rotation={[0, v.dir > 0 ? 0 : Math.PI, 0]} pintura={v.pintura} />
        ),
      )}
    </group>
  );
}
