import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Z_CARRIL_BUS } from '../../config/trazado';
import { cicloColectivo, X_DETENIDO } from '../util/ciclos';
import { Auto, Colectivo } from '../escena/Elementos';

/** Colectivo (sentido Este → Oeste) que llega, se detiene en la parada y sigue. */
export function BusEnParada({ autoDetras = false, z = Z_CARRIL_BUS, xDetenido = X_DETENIDO, desfase = 0, linea = '9', destino = 'SANTA ANA · ALTO COMEDERO', color = '#E5484D' }: { autoDetras?: boolean; z?: number; xDetenido?: number; desfase?: number; linea?: string; destino?: string; color?: string }) {
  const bus = useRef<THREE.Group>(null);
  const auto = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const c = cicloColectivo(clock.elapsedTime, desfase, xDetenido);
    if (bus.current) bus.current.position.x = c.x;
    if (auto.current) auto.current.position.x = c.x + 9.6;
  });
  return (
    <group>
      <Colectivo ref={bus} position={[0, 0, z]} rotation={[0, Math.PI, 0]} linea={linea} destino={destino} color={color} />
      {autoDetras && <Auto ref={auto} position={[0, 0, z]} rotation={[0, Math.PI, 0]} pintura={3} />}
    </group>
  );
}
