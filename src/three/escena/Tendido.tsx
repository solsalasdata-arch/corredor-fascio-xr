import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { T } from '../../config/trazado';
import { aleatorio } from '../util/geometria';
import { useMat } from '../util/materiales';
import { xLibre } from './Calle';

/**
 * Tendido aéreo de la vereda sur, como se ve en el video de relevamiento: postes de hormigón
 * junto al cordón con crucetas, cables de media/baja tensión, mazos de telefonía y fibra que
 * cuelgan con flecha entre postes y acometidas domiciliarias que cruzan hacia las fachadas.
 * Es el detalle que más "ancla" la escena a una calle real de Jujuy.
 */
const Z_POSTE = T.medioAnchoCalzada + 0.38;
const X_POSTES = [-166, -131, -97, -62, -27, 6, 30, 64, 98, 132, 164].filter((x) => xLibre(x, 'sur', 1.5));
const ALTO = 9.4;

interface Cable { y: number; dz: number; flecha: number; r: number }
const CABLES: Cable[] = [
  // media tensión en la cruceta superior
  { y: ALTO - 0.45, dz: -0.6, flecha: 0.35, r: 0.011 },
  { y: ALTO - 0.45, dz: 0, flecha: 0.35, r: 0.011 },
  { y: ALTO - 0.45, dz: 0.6, flecha: 0.35, r: 0.011 },
  // baja tensión preensamblada
  { y: ALTO - 1.6, dz: 0.12, flecha: 0.6, r: 0.026 },
  // telefonía, cable y fibra (mazos más gruesos y más caídos)
  { y: ALTO - 2.6, dz: 0.16, flecha: 0.75, r: 0.022 },
  { y: ALTO - 2.75, dz: 0.18, flecha: 0.95, r: 0.03 },
  { y: ALTO - 2.9, dz: 0.2, flecha: 1.1, r: 0.017 },
];

/** Catenaria aproximada (parábola) entre a y b con flecha f en el centro, más un leve desvío lateral. */
function curva(a: THREE.Vector3, b: THREE.Vector3, f: number, lateral = 0) {
  const pts: THREE.Vector3[] = [];
  const N = 18;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = a.clone().lerp(b, t);
    const k = 4 * t * (1 - t);
    p.y -= f * k;
    p.z += lateral * k;
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts);
}

export function Tendido() {
  const m = useMat();
  const { postes, crucetas, cables, aisladores } = useMemo(() => {
    const r = aleatorio(808);
    const postes: THREE.BufferGeometry[] = [];
    const crucetas: THREE.BufferGeometry[] = [];
    const cables: THREE.BufferGeometry[] = [];
    const aisladores: THREE.BufferGeometry[] = [];
    X_POSTES.forEach((x, i) => {
      const inc = (r() - 0.5) * 0.02;
      const p = new THREE.CylinderGeometry(0.1, 0.17, ALTO, 10);
      p.rotateZ(inc);
      p.translate(x, T.alturaCordon + ALTO / 2, Z_POSTE);
      postes.push(p);
      // cruceta de hormigón (perpendicular a la avenida)
      const c = new THREE.BoxGeometry(0.12, 0.12, 1.6);
      c.translate(x, T.alturaCordon + ALTO - 0.6, Z_POSTE);
      crucetas.push(c);
      // ménsula del preensamblado y cajas/morsetos de telefonía
      const mn = new THREE.BoxGeometry(0.08, 0.08, 0.35);
      mn.translate(x, T.alturaCordon + ALTO - 1.6, Z_POSTE + 0.12);
      crucetas.push(mn);
      if (i % 2 === 0) {
        const caja = new THREE.BoxGeometry(0.22, 0.34, 0.14);
        caja.translate(x, T.alturaCordon + ALTO - 3.3, Z_POSTE + 0.17);
        crucetas.push(caja);
      }
      for (const dz of [-0.6, 0, 0.6]) {
        const a = new THREE.CylinderGeometry(0.035, 0.05, 0.16, 6);
        a.translate(x, T.alturaCordon + ALTO - 0.47, Z_POSTE + dz);
        aisladores.push(a);
      }
      // acometidas domiciliarias hacia las fachadas (1 o 2 por poste)
      const n = 1 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const a = new THREE.Vector3(x, T.alturaCordon + ALTO - 1.7, Z_POSTE + 0.12);
        const b = new THREE.Vector3(x + (r() - 0.5) * 14, 4.2 + r() * 2, T.lineaFachada - 0.05);
        const g = new THREE.TubeGeometry(curva(a, b, 0.25 + r() * 0.3), 12, 0.009, 4, false);
        cables.push(g);
      }
    });
    for (let i = 0; i < X_POSTES.length - 1; i++) {
      const x0 = X_POSTES[i], x1 = X_POSTES[i + 1];
      for (const c of CABLES) {
        const a = new THREE.Vector3(x0, T.alturaCordon + c.y, Z_POSTE + c.dz);
        const b = new THREE.Vector3(x1, T.alturaCordon + c.y, Z_POSTE + c.dz);
        const f = c.flecha * ((x1 - x0) / 35) * (0.85 + r() * 0.3);
        cables.push(new THREE.TubeGeometry(curva(a, b, f, (r() - 0.5) * 0.15), 40, c.r, 5, false));
      }
    }
    const merge = (l: THREE.BufferGeometry[]) => {
      const g = mergeGeometries(l.map((x) => (x.index ? x.toNonIndexed() : x)))!;
      l.forEach((x) => x.dispose());
      return g;
    };
    return { postes: merge(postes), crucetas: merge(crucetas), cables: merge(cables), aisladores: merge(aisladores) };
  }, []);
  // geometrías propias: se liberan al desmontar (los materiales son compartidos y no se tocan)
  useEffect(() => () => [postes, crucetas, cables, aisladores].forEach((g) => g.dispose()), [postes, crucetas, cables, aisladores]);
  return (
    <group name="tendido-aereo">
      <mesh geometry={postes} material={m.hormigon} castShadow receiveShadow />
      <mesh geometry={crucetas} material={m.hormigonOscuro} castShadow />
      <mesh geometry={aisladores} material={m.plasticoGris} />
      <mesh geometry={cables} material={m.goma} castShadow />
    </group>
  );
}
