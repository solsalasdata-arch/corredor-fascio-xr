import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MEDIO_LARGO, Z_CARRIL_CENTRAL, Z_CARRIL_SUR } from '../../config/trazado';
import { Auto, Colectivo } from './Elementos';

interface Vehiculo { z: number; dir: 1 | -1; v: number; x0: number; tipo: 'auto' | 'bus'; pintura: number }

const ZC = Z_CARRIL_CENTRAL, ZS = Z_CARRIL_SUR;
/** Tránsito particular en los 2 carriles generales (central y sur); misma velocidad por carril para no superponerse. */
const VEHICULOS: Vehiculo[] = [
  { z: ZC, dir: -1, v: 11, x0: 0, tipo: 'auto', pintura: 0 },
  { z: ZC, dir: -1, v: 11, x0: 70, tipo: 'auto', pintura: 3 },
  { z: ZC, dir: -1, v: 11, x0: 150, tipo: 'auto', pintura: 1 },
  { z: ZC, dir: -1, v: 11, x0: 245, tipo: 'bus', pintura: 0 },
  { z: ZS, dir: -1, v: 9, x0: 120, tipo: 'auto', pintura: 4 },
  { z: ZS, dir: -1, v: 9, x0: 10, tipo: 'auto', pintura: 2 },
  { z: ZS, dir: -1, v: 9, x0: 50, tipo: 'auto', pintura: 5 },
  { z: ZS, dir: -1, v: 9, x0: 190, tipo: 'auto', pintura: 1 },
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
