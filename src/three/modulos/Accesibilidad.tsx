import { useMemo } from 'react';
import { T, ESQUINA_OESTE, ESQUINA_ESTE, MEDIO_LARGO } from '../../config/trazado';
import { planoMundo } from '../util/geometria';
import { materiales } from '../util/materiales';
import type { Rect } from '../util/piezas';
import { Caja } from '../escena/Elementos';

/** Rampa de esquina sobre Av. Fascio (alineada con la senda que cruza la avenida). */
export const RAMPA = { x0: ESQUINA_OESTE - 4.8, x1: ESQUINA_OESTE - 1.8, z0: T.cordonPropuesta, z1: T.cordonPropuesta + 1.5 } as const;
/** Franja (en Z) de la senda peatonal que cruza la calle Lamadrid. */
export const SENDA_LAMADRID = { z0: 8.9, z1: 10.9 } as const;
/** Rampas a ambos lados del cruce de calle Lamadrid. */
export const RAMPAS_LAMADRID: Rect[] = [
  { x0: ESQUINA_OESTE - 1.5, x1: ESQUINA_OESTE, z0: SENDA_LAMADRID.z0, z1: SENDA_LAMADRID.z1 },
  { x0: ESQUINA_ESTE, x1: ESQUINA_ESTE + 1.5, z0: SENDA_LAMADRID.z0, z1: SENDA_LAMADRID.z1 },
];
/** Huecos en la vereda de la propuesta donde van las rampas. */
export const HUECOS_RAMPAS: Rect[] = [RAMPA, ...RAMPAS_LAMADRID];

function Solado({ x0, x1, z0, z1, alerta = false, girar = false }: { x0: number; x1: number; z0: number; z1: number; alerta?: boolean; girar?: boolean }) {
  const m = materiales('propuesta');
  const w = x1 - x0, d = z1 - z0;
  const geo = useMemo(() => (girar ? planoMundo(d, w, 0.4) : planoMundo(w, d, 0.4)), [w, d, girar]);
  return (
    <mesh geometry={geo} position={[(x0 + x1) / 2, T.alturaCordon + 0.006, (z0 + z1) / 2]} rotation={[0, girar ? Math.PI / 2 : 0, 0]} material={alerta ? m.podoAlerta : m.podoGuia} receiveShadow />
  );
}

/** Rampa que baja hacia la calzada. `baja`: lado por el que desciende. */
function Rampa({ r, baja }: { r: Rect; baja: '+x' | '-x' | '-z' }) {
  const m = materiales('propuesta');
  const hc = T.alturaCordon;
  const enX = baja !== '-z';
  const largoPend = enX ? r.x1 - r.x0 : r.z1 - r.z0;
  const ancho = enX ? r.z1 - r.z0 : r.x1 - r.x0;
  const largo = Math.hypot(largoPend, hc);
  const ang = Math.atan2(hc, largoPend);
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  const rot: [number, number, number] = baja === '-z' ? [-ang, 0, 0] : baja === '+x' ? [0, 0, -ang] : [0, 0, ang];
  const s: [number, number, number] = enX ? [largo, 0.08, ancho] : [ancho, 0.08, largo];
  // Laterales amarillos de la rampa
  const lados: [number, number, number][] = enX ? [[cx, hc / 2, r.z0 - 0.05], [cx, hc / 2, r.z1 + 0.05]] : [[r.x0 - 0.05, hc / 2, cz], [r.x1 + 0.05, hc / 2, cz]];
  return (
    <group>
      <mesh position={[cx, hc / 2 - 0.04, cz]} rotation={rot} material={m.hormigon} receiveShadow>
        <boxGeometry args={s} />
      </mesh>
      {lados.map((p, i) => (
        <Caja key={i} p={p} s={enX ? [largoPend, hc, 0.1] : [0.1, hc, largoPend]} m={m.pinturaAmarilla} sombra={false} />
      ))}
    </group>
  );
}

/** Baldosas podotáctiles de guía/alerta y rampas peatonales en la esquina Fascio y Lamadrid. */
export function Accesibilidad() {
  const zGuia = 9.25;
  const [lw, le] = RAMPAS_LAMADRID;
  return (
    <group name="accesibilidad">
      {/* Línea guía longitudinal hasta la esquina */}
      <Solado x0={-MEDIO_LARGO + 10} x1={lw.x0 - 0.6} z0={zGuia - 0.2} z1={zGuia + 0.2} />
      {/* Guía transversal hasta el punto de ascenso + alerta junto al cordón */}
      <Solado x0={1.85} x1={2.25} z0={T.cordonPropuesta + 0.75} z1={zGuia - 0.2} girar />
      <Solado x0={1.05} x1={3.05} z0={T.cordonPropuesta + 0.15} z1={T.cordonPropuesta + 0.75} alerta />
      {/* Rampa sobre Av. Fascio */}
      <Rampa r={RAMPA} baja="-z" />
      <Solado x0={RAMPA.x0} x1={RAMPA.x1} z0={RAMPA.z1} z1={RAMPA.z1 + 0.6} alerta />
      <Solado x0={RAMPA.x0 + 1.3} x1={RAMPA.x0 + 1.7} z0={RAMPA.z1 + 0.6} z1={zGuia - 0.2} girar />
      {/* Rampas del cruce de calle Lamadrid */}
      <Rampa r={lw} baja="+x" />
      <Solado x0={lw.x0 - 0.6} x1={lw.x0} z0={lw.z0} z1={lw.z1} alerta />
      <Rampa r={le} baja="-x" />
      <Solado x0={le.x1} x1={le.x1 + 0.6} z0={le.z0} z1={le.z1} alerta />
      <Solado x0={le.x1 + 0.6} x1={MEDIO_LARGO - 10} z0={zGuia - 0.2} z1={zGuia + 0.2} />
    </group>
  );
}
