import { useMemo } from 'react';
import * as THREE from 'three';
import { T, MEDIO_LARGO, CALLES, bordes, tramos, sobreCalle, NOMBRE_AVENIDA } from '../../config/trazado';
import { restarHuecos } from '../util/piezas';
import { PLAZA_ASCENSOR } from './AscensorUrbano';
import { planoMundo } from '../util/geometria';
import { useMat } from '../util/materiales';
import { propuestaConfig } from '../../config/propuestaConfig';
import { Auto, Bloque, Cartel, Luminaria } from './Elementos';

/** Tramos de vereda a lo largo de la avenida, interrumpidos por la calle transversal. */
export const TRAMOS_X: [number, number][] = tramos('sur');

/** Líneas discontinuas en X a una coordenada Z (evita la intersección). */
export function LineaVial({ z, ancho = 0.12, trazo = 3, hueco = 5, m, desde = -MEDIO_LARGO, hasta = MEDIO_LARGO }: { z: number; ancho?: number; trazo?: number; hueco?: number; m: THREE.Material; desde?: number; hasta?: number }) {
  const geo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const paso = trazo + hueco;
    for (let x = desde; x < hasta; x += paso) {
      const x1 = Math.min(x + trazo, hasta);
      if (sobreCalle(x, x1, z < 0 ? 'norte' : 'sur', 0.5)) continue;
      const g = new THREE.PlaneGeometry(x1 - x, ancho);
      g.rotateX(-Math.PI / 2);
      g.translate((x + x1) / 2, 0, 0);
      geos.push(g);
    }
    return mergeSimple(geos);
  }, [ancho, trazo, hueco, desde, hasta, z]);
  return <mesh geometry={geo} position={[0, 0.006, z]} material={m} receiveShadow />;
}

/** Cruce peatonal tipo cebra (franjas a lo largo de X, cruzando en Z). */
export function Cebra({ x0, x1, z0, z1, m }: { x0: number; x1: number; z0: number; z1: number; m: THREE.Material }) {
  const geo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (let z = z0 + 0.3; z + 0.5 <= z1; z += 1) {
      const g = new THREE.PlaneGeometry(x1 - x0, 0.5);
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, 0, z + 0.25);
      geos.push(g);
    }
    return mergeSimple(geos);
  }, [x0, x1, z0, z1]);
  return <mesh geometry={geo} position={[0, 0.007, 0]} material={m} receiveShadow />;
}

/** Senda peatonal que cruza una calle transversal (franjas a lo largo de Z, cruzando en X). */
export function CebraX({ x0, x1, z0, z1, m }: { x0: number; x1: number; z0: number; z1: number; m: THREE.Material }) {
  const geo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (let x = x0 + 0.3; x + 0.5 <= x1; x += 1) {
      const g = new THREE.PlaneGeometry(0.5, z1 - z0);
      g.rotateX(-Math.PI / 2);
      g.translate(x + 0.25, 0, (z0 + z1) / 2);
      geos.push(g);
    }
    return mergeSimple(geos);
  }, [x0, x1, z0, z1]);
  return <mesh geometry={geo} position={[0, 0.007, 0]} material={m} receiveShadow />;
}

/** Poste nomenclador con los nombres de ambas calles. */
function Nomenclador({ x, z, transversal }: { x: number; z: number; transversal: string }) {
  const m = useMat();
  const c = propuestaConfig.calles;
  return (
    <group position={[x, T.alturaCordon, z]}>
      <mesh position={[0, 1.6, 0]} material={m.aceroOscuro} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 3.2, 8]} />
      </mesh>
      {[0, Math.PI].map((r) => (
        <Cartel key={'a' + r} texto={c.avenida} ancho={1.9} alto={0.24} position={[0, 2.95, 0]} rotation={[0, r, 0]} fondo="#1d5a8a" />
      ))}
      {[Math.PI / 2, -Math.PI / 2].map((r) => (
        <Cartel key={'t' + r} texto={transversal} ancho={1.5} alto={0.24} position={[0, 3.25, 0]} rotation={[0, r, 0]} fondo="#1d5a8a" />
      ))}
    </group>
  );
}

/** Fusiona geometrías no indexadas/indexadas simples en una sola. */
export function mergeSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let off = 0;
  for (const g of geos) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u.getX(i), u.getY(i));
    }
    const ix = g.index;
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + off);
    off += p.count;
    g.dispose();
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

const xLibre = (x: number, lado: 'sur' | 'norte', margen = 2.5) => !sobreCalle(x - margen, x + margen, lado) && (lado === 'sur' || x < PLAZA_ASCENSOR.x0 - margen || x > PLAZA_ASCENSOR.x1 + margen);

/** Flecha de sentido único pintada en el carril (apunta hacia −X, de Balcarce a Senador Pérez). */
function Flecha({ x, z, m }: { x: number; z: number; m: THREE.Material }) {
  return (
    <group position={[x, 0.007, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.9, 0, 0]} material={m} receiveShadow><planeGeometry args={[3, 0.22]} /></mesh>
      {[0.55, -0.55].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, r]} position={[-0.75, 0, r * 0.62]} material={m} receiveShadow><planeGeometry args={[1.4, 0.22]} /></mesh>
      ))}
    </group>
  );
}

/** Elementos comunes a ambos estados: calzada de sentido único, vereda norte, calles transversales, estacionados. */
export function Calle() {
  const m = useMat();
  const H = T.medioAnchoCalzada;
  const F = T.lineaFachada;
  const v = T.veredasTransversales;
  const geoAv = useMemo(() => planoMundo(T.largoTramo, 2 * H, 4), [H]);
  const geoSuelo = useMemo(() => planoMundo(900, 452, 4), []);
  const veredaNorte = tramos('norte').flatMap(([x0, x1]) => restarHuecos({ x0, x1, z0: -F, z1: -H }, [{ x0: PLAZA_ASCENSOR.x0, x1: PLAZA_ASCENSOR.x1, z0: -F - 1, z1: -H + 1 }]));
  return (
    <group name="calle-comun">
      <mesh geometry={geoSuelo} position={[0, -0.03, -F + 226]} material={m.hormigonOscuro} receiveShadow />
      <mesh geometry={geoAv} material={m.asfalto} receiveShadow />
      {CALLES.map((c) => (
        <group key={c.id}>
          <mesh position={[c.x, -0.002, H + 60]} rotation={[-Math.PI / 2, 0, 0]} material={m.asfalto} receiveShadow>
            <planeGeometry args={[c.ancho, 120]} />
          </mesh>
          {/* Veredas de la calle transversal (lado sur) */}
          {[bordes(c)[0] - v, bordes(c)[1]].map((x0) => (
            <Bloque key={x0} x={[x0, x0 + v]} y={[0, T.alturaCordon]} z={[F, 120]} m={m.veredaVieja} esc={1.2} sombra={false} />
          ))}
          {/* Nomencladores en las esquinas */}
          <Nomenclador x={bordes(c)[0] - 0.4} z={F - 0.4} transversal={c.nombre} />
          <Nomenclador x={bordes(c)[1] + 0.4} z={F - 0.4} transversal={c.nombre} />
          {c.cruza && <Nomenclador x={bordes(c)[1] + 0.4} z={-H - 0.6} transversal={c.nombre} />}
        </group>
      ))}
      <Nomenclador x={PLAZA_ASCENSOR.x1 - 0.6} z={-H - 0.6} transversal="ASCENSOR URBANO" />

      {/* Vereda norte (balcón sobre la barranca) */}
      {veredaNorte.map((r, i) => (
        <group key={i}>
          <Bloque x={[r.x0, r.x1]} y={[0, T.alturaCordon]} z={[-F, -H - 0.15]} m={m.veredaVieja} esc={1.2} sombra={false} />
          <Bloque x={[r.x0, r.x1]} y={[0, T.alturaCordon]} z={[-H - 0.15, -H]} m={m.hormigon} esc={1} sombra={false} />
        </group>
      ))}

      {/* Demarcación de sentido único Este → Oeste */}
      <LineaVial z={0} m={m.pinturaBlanca} />
      <LineaVial z={-T.anchoCarril} m={m.pinturaBlanca} />
      <LineaVial z={-2 * T.anchoCarril} m={m.pinturaBlanca} ancho={0.1} trazo={1000} hueco={0} />
      {[-100, -45, 40, 80, 150].flatMap((x) => [-4.95, -1.65, 1.65].map((z) => <Flecha key={x + '_' + z} x={x} z={z} m={m.pinturaBlanca} />))}

      {/* Autos estacionados mano norte */}
      {[-163, -128, -112, -96, -70, -55, -40, 2, 9, 16, 30, 48, 61, 75, 96, 128, 140].filter((x) => xLibre(x, 'norte')).map((x, i) => (
        <Auto key={x} position={[x, 0, -7.8]} rotation={[0, Math.PI, 0]} pintura={i + 2} />
      ))}
      {/* Luminarias de sodio existentes en la vereda norte */}
      {[-125, -85, -45, 12, 55, 95, 140].filter((x) => xLibre(x, 'norte', 1)).map((x) => (
        <Luminaria key={x} position={[x, T.alturaCordon, -H - 0.5]} tipo="sodio" haciaZ={1} />
      ))}
    </group>
  );
}

export { NOMBRE_AVENIDA };
