import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Z_CARRIL_BUS } from '../../config/trazado';
import { cicloColectivo } from '../util/ciclos';
import { Auto, Colectivo } from '../escena/Elementos';

/** Colectivo que llega, se detiene en la parada y sigue. Opcionalmente un auto queda trabado detrás. */
export function BusEnParada({ autoDetras = false, z = Z_CARRIL_BUS }: { autoDetras?: boolean; z?: number }) {
  const bus = useRef<THREE.Group>(null);
  const auto = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const c = cicloColectivo(clock.elapsedTime);
    if (bus.current) bus.current.position.x = c.x;
    if (auto.current) auto.current.position.x = c.x - 9.6;
  });
  return (
    <group>
      <Colectivo ref={bus} position={[0, 0, z]} linea="9" destino="SANTA ANA · ALTO COMEDERO" color="#E5484D" />
      {autoDetras && <Auto ref={auto} position={[0, 0, z]} pintura={3} />}
    </group>
  );
}
