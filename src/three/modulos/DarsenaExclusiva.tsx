import { useMemo } from 'react';
import * as THREE from 'three';
import { T, tramos, sobreCalle } from '../../config/trazado';
import { CRUCES_FASCIO } from './Accesibilidad';
import { X_DETENIDO, X_DETENIDO_SECUNDARIA } from '../util/ciclos';
import { restarHuecos } from '../util/piezas';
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
    <group position={[x, 0.009, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat}>
        <planeGeometry args={[2.8, 3.2]} />
      </mesh>
    </group>
  );
}

/** Recuadro de dársena de 18 m centrado en el colectivo detenido, con borde de andén accesible. */
function Darsena({ xc }: { xc: number }) {
  const m = materiales('propuesta');
  const z0 = T.anchoCarril + 0.12, z1 = T.cordonPropuesta;
  const zc = (z0 + z1) / 2, ancho = z1 - z0;
  const xa = xc - LARGO_DARSENA / 2, xb = xc + LARGO_DARSENA / 2;
  const zigzag = useMemo(() => {
    const items: { x: number; rot: number }[] = [];
    for (let x = xa + 0.5; x < xb - 0.5; x += 1) items.push({ x, rot: items.length % 2 ? 0.9 : -0.9 });
    return items;
  }, [xa, xb]);
  return (
    <group>
      <Caja p={[xa, 0.008, zc]} s={[0.2, 0.01, ancho - 0.1]} m={m.pinturaAmarilla} sombra={false} />
      <Caja p={[xb, 0.008, zc]} s={[0.2, 0.01, ancho - 0.1]} m={m.pinturaAmarilla} sombra={false} />
      <Caja p={[xc, 0.008, z1 - 0.2]} s={[xb - xa, 0.01, 0.15]} m={m.pinturaAmarilla} sombra={false} />
      {zigzag.map((zz, i) => (
        <Caja key={i} p={[zz.x, 0.008, z0 + 0.45]} s={[1.25, 0.01, 0.13]} m={m.pinturaAmarilla} rot={[0, zz.rot, 0]} sombra={false} />
      ))}
      <Leyenda x={xc + 2} z={zc + 0.25} texto="PARADA" color="#e8b10c" />
      <Leyenda x={xb + 2.2} z={zc} texto="ESCOLAR" />
      <Caja p={[xc, T.alturaCordon + 0.003, z1 + 0.075]} s={[xb - xa, 0.008, 0.15]} m={m.pinturaAmarilla} sombra={false} />
      <Caja p={[xc, T.alturaCordon / 2, z1 - 0.004]} s={[xb - xa, T.alturaCordon, 0.01]} m={m.pinturaAmarilla} sombra={false} />
    </group>
  );
}

/** Carril exclusivo coloreado (sentido Este → Oeste) + dársenas en la parada principal y la secundaria. */
export function DarsenaExclusiva() {
  const m = materiales('propuesta');
  const z0 = T.anchoCarril + 0.12, z1 = T.cordonPropuesta;
  const zc = (z0 + z1) / 2, ancho = z1 - z0;
  const carril = useMemo(
    () => tramos('sur').flatMap(([a, b]) => restarHuecos({ x0: a, x1: b, z0: 0, z1: 1 }, CRUCES_FASCIO.map((c) => ({ x0: c.x0 - 0.8, x1: c.x1 + 0.8, z0: -1, z1: 2 })))).filter((r) => r.x1 - r.x0 > 1),
    [],
  );
  const geos = useMemo(() => carril.map((r) => planoMundo(r.x1 - r.x0, ancho, 4)), [carril, ancho]);
  const leyendas = [-125, -95, -60, -32, 30, 52, 102, 140].filter((x) => !sobreCalle(x - 2, x + 2) && !CRUCES_FASCIO.some((c) => x + 2 > c.x0 && x - 2 < c.x1));
  return (
    <group name="darsena-exclusiva">
      {carril.map((r, i) => (
        <mesh key={i} geometry={geos[i]} position={[(r.x0 + r.x1) / 2, 0.003, zc]} material={m.asfaltoBus} receiveShadow />
      ))}
      {leyendas.map((x) => (
        <Leyenda key={x} x={x} z={zc} texto="SOLO BUS" />
      ))}
      <Darsena xc={X_DETENIDO} />
      <Darsena xc={X_DETENIDO_SECUNDARIA} />
    </group>
  );
}
