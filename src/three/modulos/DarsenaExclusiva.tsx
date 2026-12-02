import { useMemo } from 'react';
import * as THREE from 'three';
import { T, MEDIO_LARGO, ESQUINA_ESTE } from '../../config/trazado';
import { RAMPA } from './Accesibilidad';
import { X_DETENIDO } from '../util/ciclos';
import { planoMundo } from '../util/geometria';
import { materiales, registrarExtra } from '../util/materiales';
import { texTextoVial } from '../util/texturas';
import { Caja } from '../escena/Elementos';

export const LARGO_DARSENA = 18;

function Leyenda({ x, texto, color, z }: { x: number; texto: string; color?: string; z: number }) {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: texTextoVial(texto, color), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4 });
    registrarExtra('propuesta', m);
    return m;
  }, [texto, color]);
  return (
    <group position={[x, 0.009, z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat}>
        <planeGeometry args={[2.8, 3.2]} />
      </mesh>
    </group>
  );
}

/** Carril exclusivo coloreado + dársena demarcada frente a la parada. */
export function DarsenaExclusiva() {
  const m = materiales('propuesta');
  const z0 = T.anchoCarril + 0.12, z1 = T.cordonPropuesta;
  const zc = (z0 + z1) / 2, ancho = z1 - z0;
  const tramos: [number, number][] = [[-MEDIO_LARGO, RAMPA.x0 - 0.8], [ESQUINA_ESTE, MEDIO_LARGO]];
  const geos = useMemo(() => tramos.map(([a, b]) => planoMundo(b - a, ancho, 4)), [ancho]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Dársena de 18 m centrada en el colectivo detenido. */
  const xa = X_DETENIDO - LARGO_DARSENA / 2, xb = X_DETENIDO + LARGO_DARSENA / 2;
  const zigzag = useMemo(() => {
    const items: { x: number; rot: number }[] = [];
    for (let x = xa + 0.5; x < xb - 0.5; x += 1) items.push({ x, rot: items.length % 2 ? 0.9 : -0.9 });
    return items;
  }, [xa, xb]);
  return (
    <group name="darsena-exclusiva">
      {tramos.map(([a, b], i) => (
        <mesh key={i} geometry={geos[i]} position={[(a + b) / 2, 0.003, zc]} material={m.asfaltoBus} receiveShadow />
      ))}
      {[-60, -32, 22, 60].map((x) => (
        <Leyenda key={x} x={x} z={zc} texto="SOLO BUS" />
      ))}
      {/* Recuadro de dársena */}
      <Caja p={[xa, 0.008, zc]} s={[0.2, 0.01, ancho - 0.1]} m={m.pinturaAmarilla} sombra={false} />
      <Caja p={[xb, 0.008, zc]} s={[0.2, 0.01, ancho - 0.1]} m={m.pinturaAmarilla} sombra={false} />
      <Caja p={[X_DETENIDO, 0.008, z1 - 0.2]} s={[xb - xa, 0.01, 0.15]} m={m.pinturaAmarilla} sombra={false} />
      {zigzag.map((zz, i) => (
        <Caja key={i} p={[zz.x, 0.008, z0 + 0.45]} s={[1.25, 0.01, 0.13]} m={m.pinturaAmarilla} rot={[0, zz.rot, 0]} sombra={false} />
      ))}
      <Leyenda x={X_DETENIDO - 2} z={zc + 0.25} texto="PARADA" color="#e8b10c" />
      <Leyenda x={xa - 2.2} z={zc} texto="ESCOLAR" />
      {/* Borde de andén accesible (cordón demarcado en amarillo a lo largo de la dársena) */}
      <Caja p={[X_DETENIDO, T.alturaCordon + 0.003, z1 + 0.075]} s={[xb - xa, 0.008, 0.15]} m={m.pinturaAmarilla} sombra={false} />
      <Caja p={[X_DETENIDO, T.alturaCordon / 2, z1 - 0.004]} s={[xb - xa, T.alturaCordon, 0.01]} m={m.pinturaAmarilla} sombra={false} />
    </group>
  );
}
