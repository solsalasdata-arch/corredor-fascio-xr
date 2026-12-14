import { useMemo } from 'react';
import * as THREE from 'three';
import { T } from '../../config/trazado';
import { aleatorio } from '../util/geometria';
import { materiales, registrarExtra } from '../util/materiales';
import { Caja } from '../escena/Elementos';
import { mergeSimple } from '../escena/Calle';

/** Tramos (en X) con cantero separador entre el carril exclusivo y los carriles generales, junto a las dársenas y fuera de los cruces. */
export const CANTEROS: [number, number][] = [[-96, -86], [-80, -67], [-62, -54], [-1, 14], [19, 27], [36, 46], [58, 72]];
const ANCHO = 0.8, ALTO = 0.2;

/** Isleta de hormigón con extremos redondeados, plantada con pastos ornamentales y arbustos bajos. */
function Cantero({ x0, x1, semilla }: { x0: number; x1: number; semilla: number }) {
  const m = materiales('propuesta');
  const largo = x1 - x0, xc = (x0 + x1) / 2;
  const [pastos, secos, arbustos] = useMemo(() => {
    const r = aleatorio(semilla * 31 + 7);
    const verdes: THREE.BufferGeometry[] = [], pajizos: THREE.BufferGeometry[] = [], matas: THREE.BufferGeometry[] = [];
    for (let x = -largo / 2 + 0.1; x < largo / 2 - 0.1; x += 0.3 + r() * 0.25) {
      const z = (r() - 0.5) * (ANCHO - 0.35);
      if (r() < 0.22) {
        const s = 0.2 + r() * 0.14;
        const g = new THREE.IcosahedronGeometry(s, 1);
        g.scale(1.25, 0.75, 1);
        g.translate(x, ALTO + s * 0.55, z);
        matas.push(g);
        continue;
      }
      const destino = r() < 0.3 ? pajizos : verdes;
      const hojas = 7 + Math.floor(r() * 4), alto = 0.4 + r() * 0.35;
      for (let i = 0; i < hojas; i++) {
        const g = new THREE.ConeGeometry(0.035, alto * (0.7 + r() * 0.3), 4, 1);
        g.translate(0, alto * 0.42, 0);
        g.rotateZ((r() - 0.5) * 0.9);
        g.rotateY(r() * Math.PI * 2);
        g.translate(x + (r() - 0.5) * 0.1, ALTO, z + (r() - 0.5) * 0.1);
        destino.push(g);
      }
    }
    return [mergeSimple(verdes), mergeSimple(pajizos), mergeSimple(matas)];
  }, [largo, semilla]);
  return (
    <group position={[xc, 0, -T.anchoCarril + 0.2]}>
      <Caja p={[0, ALTO / 2, 0]} s={[largo, ALTO, ANCHO]} m={m.hormigon} esc={1} />
      {[-1, 1].map((k) => (
        <mesh key={k} position={[(k * largo) / 2, ALTO / 2, 0]} material={m.hormigon} castShadow receiveShadow>
          <cylinderGeometry args={[ANCHO / 2, ANCHO / 2, ALTO, 20]} />
        </mesh>
      ))}
      <Caja p={[0, ALTO + 0.004, 0]} s={[largo, 0.01, ANCHO - 0.24]} m={m.tierra} sombra={false} />
      <mesh geometry={pastos} material={m.follaje} castShadow />
      <mesh geometry={secos} material={m.follajeSeco} castShadow />
      <mesh geometry={arbustos} material={m.follaje} castShadow />
      {/* Línea amarilla de borde hacia los carriles generales */}
      <Caja p={[0, 0.008, ANCHO / 2 + 0.2]} s={[largo + ANCHO, 0.01, 0.12]} m={m.pinturaAmarilla} sombra={false} />
    </group>
  );
}

/** Variante en estudio (`?cantero=metrobus`): cantero de hormigón facetado tipo Metrobús de Av. Corrientes. */
const MB = { ancho: 0.95, alto: 0.55, tramo: 1.8, saliente: 0.17 };

/** Caras laterales facetadas: cada tramo es una "punta de diamante" que sale hacia afuera a distinta altura. */
function geoFacetada(largo: number, semilla: number) {
  const r = aleatorio(semilla * 13 + 5);
  const pos: number[] = [], uv: number[] = [];
  const tri = (...v: number[][]) => { for (const p of v) { pos.push(p[0], p[1], p[2]); uv.push(p[0] * 0.8 + p[2] * 0.8, p[1] * 0.8); } };
  const n = Math.max(1, Math.round(largo / MB.tramo)), paso = largo / n, H = MB.alto, W = MB.ancho / 2;
  for (const lado of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const x0 = -largo / 2 + i * paso, x1 = x0 + paso;
      const xp = x0 + paso * (0.3 + r() * 0.4), yp = H * (i % 2 ? 0.62 : 0.32) + (r() - 0.5) * 0.06;
      const zb = lado * W, zp = lado * (W + MB.saliente * (0.7 + r() * 0.5));
      const BL = [x0, 0, zb], BR = [x1, 0, zb], TL = [x0, H, zb], TR = [x1, H, zb], P = [xp, yp, zp];
      // Orden de vértices según el lado para que las normales miren hacia afuera.
      if (lado > 0) tri(BL, BR, P, BR, TR, P, TR, TL, P, TL, BL, P);
      else tri(BR, BL, P, TR, BR, P, TL, TR, P, BL, TL, P);
    }
  }
  // Testeros en punta (chanfle) y tapa con borde.
  for (const k of [-1, 1]) {
    const x = k * largo / 2, xt = x + k * 0.35;
    const a = [x, 0, -W], b = [x, 0, W], c = [x, H, W], d = [x, H, -W], e = [xt, 0, 0], f = [xt, H, 0];
    if (k > 0) tri(a, e, f, a, f, d, e, b, c, e, c, f, d, f, c);
    else tri(e, a, f, f, a, d, b, e, c, c, e, f, f, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const matsPlantas: Record<string, THREE.MeshStandardMaterial> = {};
/** Materiales lisos para las plantas del cantero (morado de tradescantia, verdes de arbustos, tierra oscura). */
function materialPlanta(color: string, dobleCara = false) {
  if (!matsPlantas[color]) {
    matsPlantas[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, side: dobleCara ? THREE.DoubleSide : THREE.FrontSide });
    registrarExtra('propuesta', matsPlantas[color]);
  }
  return matsPlantas[color];
}

function CanteroMetrobus({ x0, x1, semilla }: { x0: number; x1: number; semilla: number }) {
  const m = materiales('propuesta');
  const largo = x1 - x0, xc = (x0 + x1) / 2;
  const caras = useMemo(() => geoFacetada(largo, semilla), [largo, semilla]);
  const [matas, matasClaras, moradas] = useMemo(() => {
    const r = aleatorio(semilla * 31 + 11);
    const verdes: THREE.BufferGeometry[] = [], claras: THREE.BufferGeometry[] = [], violetas: THREE.BufferGeometry[] = [];
    // Arbustos bajos (tipo pitosporo / lantana): matas irregulares de 30-60 cm, apretadas.
    const mata = (rad: number) => {
      const g = new THREE.IcosahedronGeometry(rad, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 0.75 + r() * 0.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
      g.computeVertexNormals();
      return g;
    };
    for (let x = -largo / 2 + 0.25; x < largo / 2 - 0.25; x += 0.2 + r() * 0.2) {
      for (let k = 0; k < 2; k++) {
        const s = 0.13 + r() * 0.13;
        const g = mata(s);
        g.scale(1.2, 0.9 + r() * 0.5, 1.1);
        g.translate(x + (r() - 0.5) * 0.2, MB.alto + s * (0.4 + r() * 0.9), (r() - 0.5) * 0.45);
        (r() < 0.55 ? verdes : claras).push(g);
      }
    }
    // Tradescantia morada en los bordes, cayendo sobre el hormigón.
    for (let x = -largo / 2 + 0.2; x < largo / 2 - 0.2; x += 0.25 + r() * 0.35) {
      if (r() < 0.15) continue;
      const lado = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < 11; i++) {
        const g = new THREE.PlaneGeometry(0.09, 0.3);
        g.translate(0, 0.17, 0);
        g.rotateX(lado * (0.5 + r() * 0.9));
        g.rotateY((r() - 0.5) * 1.2);
        g.translate(x + (r() - 0.5) * 0.25, MB.alto - 0.02, lado * (MB.ancho / 2 - 0.12) + (r() - 0.5) * 0.1);
        violetas.push(g);
      }
    }
    return [mergeSimple(verdes), mergeSimple(claras), mergeSimple(violetas)];
  }, [largo, semilla]);
  return (
    <group position={[xc, 0, -T.anchoCarril + 0.25]}>
      <mesh geometry={caras} material={m.hormigon} castShadow receiveShadow />
      <Caja p={[0, MB.alto - 0.03, 0]} s={[largo, 0.04, MB.ancho]} m={materialPlanta('#3b2f26')} sombra={false} />
      <mesh geometry={matas} material={materialPlanta('#3f6b2c')} castShadow />
      <mesh geometry={matasClaras} material={materialPlanta('#5f8a3a')} castShadow />
      <mesh geometry={moradas} material={materialPlanta('#6a2f7e', true)} castShadow />
      <Caja p={[0, 0.008, MB.ancho / 2 + 0.25]} s={[largo + 0.7, 0.01, 0.12]} m={m.pinturaAmarilla} sombra={false} />
    </group>
  );
}

const VARIANTE = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('cantero') : null;

export function Canteros() {
  const C = VARIANTE === 'metrobus' ? CanteroMetrobus : Cantero;
  return (
    <group name="canteros">
      {CANTEROS.map(([a, b], i) => <C key={a} x0={a} x1={b} semilla={i + 1} />)}
    </group>
  );
}
