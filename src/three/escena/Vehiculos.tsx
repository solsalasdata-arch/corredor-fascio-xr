import * as THREE from 'three';
import { forwardRef, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lienzo, textura } from '../util/texturas';
import { useEscena } from '../../store/useEscena';
import { registrarExtra, useGrupo, useMat, type Grupo } from '../util/materiales';
import { Caja, useCartel } from './Elementos';

/**
 * Vehículos del tránsito de Jujuy, modelados a partir de fotos de referencia: hatchback, sedán,
 * pickup doble cabina, taxi amarillo con número y colectivos urbanos con carrocería argentina
 * (parabrisas partido, cartel de línea, ventanillas con burletes). Sin marcas ni logos.
 *
 * Técnica: la silueta lateral se extruye y luego se "pellizca" en planta y en altura (frente y cola
 * redondeados, laterales que se cierran hacia el techo). Vidrios, burletes, juntas de puertas y
 * calcos se proyectan sobre esa misma superficie, así acompañan la curvatura de la carrocería.
 */

type V3 = [number, number, number];
type P2 = [number, number];

// ───────────────────────────── Geometría base ─────────────────────────────

interface Modelo {
  /** Silueta lateral (x hacia adelante, y hacia arriba). */
  perfil: P2[];
  ancho: number;
  /** Extremos en x (cola, frente) para el redondeo en planta. */
  xr: number; xf: number;
  /** Línea de cintura y techo (para el cierre de los laterales hacia arriba). */
  cintura: number; techo: number;
  ruedas: { x: number[]; r: number; ancho: number };
  /** Contorno de las ventanillas laterales (DLO). */
  ventanas: P2[];
  /** Parabrisas y luneta: tramos [abajo, arriba] sobre el perfil. */
  parabrisas: [P2, P2];
  luneta?: [P2, P2];
  /** Juntas verticales de puertas (x) entre `zocalo` y cintura. */
  juntas: number[];
  /** Parantes (x0, x1) que cortan el vidrio lateral. */
  parantes: [number, number][];
  faros: { x: number; y: number; w: number; h: number };
  stops: { x: number; y: number; w: number; h: number };
  caja?: { x0: number; x1: number; y: number };
}

const BISEL = 0.085;

/** Densifica una polilínea para que el pellizco en planta quede suave. */
function densificar(pts: P2[], paso = 0.06): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** Arco de pasarrueda sobre la rueda (de adelante hacia atrás), cortado a la altura del zócalo. */
function pasarrueda(cx: number, cy: number, r: number, zocalo: number, n = 14): P2[] {
  const a0 = Math.asin(Math.max(-1, Math.min(1, (zocalo - cy) / r)));
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((Math.PI - 2 * a0) * i) / n;
    pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
  }
  return pts;
}

/** Factor de ancho (0..1) en (x, y): frente/cola redondeados y laterales que cierran hacia el techo. */
function pellizco(md: Modelo, x: number, y: number) {
  const L = (md.xf - md.xr) / 2, xc = (md.xf + md.xr) / 2;
  const u = Math.min(1, Math.abs((x - xc) / L));
  // frente y cola redondeados en planta (sin "caja"): cierra ~12% a 80% del largo y ~30% en el extremo
  const enPlanta = 1 - 0.3 * Math.pow(u, 3.2);
  const t = Math.max(0, Math.min(1, (y - md.cintura) / (md.techo - md.cintura)));
  // bajo la cintura el lateral se recoge hacia el zócalo (costado abombado, no una tabla)
  const b = Math.max(0, Math.min(1, (md.cintura - y) / (md.cintura - 0.2)));
  return enPlanta * (1 - 0.22 * t * t) * (1 - 0.07 * b * b);
}

/** Medio ancho exterior de la carrocería en (x, y). */
const medio = (md: Modelo, x: number, y: number) => (md.ancho / 2 + BISEL) * pellizco(md, x, y);

function geoCarroceria(md: Modelo) {
  const sh = new THREE.Shape();
  densificar(md.perfil).forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const d = md.ancho;
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: BISEL, bevelSize: BISEL * 0.9, bevelSegments: 4, curveSegments: 4 });
  g.translate(0, 0, -d / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, p.getZ(i) * pellizco(md, x, y));
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return g;
}

/** Superficie plana en xy (contorno) proyectada sobre el lateral `lado` de la carrocería. */
function geoLateral(md: Modelo, contorno: P2[], lado: 1 | -1, despegue = 0.004) {
  const sh = new THREE.Shape();
  densificar(contorno, 0.05).forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const g = new THREE.ShapeGeometry(sh, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const bb = new THREE.Box2().setFromPoints(contorno.map(([x, y]) => new THREE.Vector2(x, y)));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, lado * (medio(md, x, y) + despegue));
    const u = (x - bb.min.x) / (bb.max.x - bb.min.x || 1);
    uv.setXY(i, lado > 0 ? u : 1 - u, (y - bb.min.y) / (bb.max.y - bb.min.y || 1));
  }
  if (lado < 0 && g.index) g.setIndex(Array.from(g.index.array).reverse());
  g.computeVertexNormals();
  return g;
}

/** Vidrio sobre un tramo inclinado del perfil (parabrisas / luneta), de lado a lado. */
function geoTramo(md: Modelo, [a, b]: [P2, P2], margen = 0.9) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 10);
  const p = g.attributes.position as THREE.BufferAttribute;
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  // normal hacia afuera del perfil (a la derecha del sentido a→b si el perfil gira horario)
  // normal del tramo que mira hacia arriba (parabrisas: arriba-adelante; luneta: arriba-atrás)
  let nx = dy / l, ny = -dx / l;
  if (ny < 0) { nx = -nx; ny = -ny; }
  const off = BISEL * 0.9 + 0.006;
  for (let i = 0; i < p.count; i++) {
    const s = p.getY(i) + 0.5, w = p.getX(i) * 2; // s: 0 abajo → 1 arriba; w: -1..1 lado a lado
    const s2 = 0.04 + s * 0.92;
    const x = a[0] + dx * s2 + nx * off, y = a[1] + dy * s2 + ny * off;
    p.setXYZ(i, x, y, w * medio(md, x, y) * margen * (1 - 0.06 * s));
  }
  g.computeVertexNormals();
  // que la cara mire hacia afuera
  const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, 0);
  if (n.x * nx + n.y * ny < 0 && g.index) { g.setIndex(Array.from(g.index.array).reverse()); g.computeVertexNormals(); }
  return g;
}

// ───────────────────────────── Modelos ─────────────────────────────

function sillaConArcos(xf: number, xr: number, zocalo: number, ruedas: number[], r: number, cy: number): P2[] {
  // de adelante hacia atrás por abajo
  const out: P2[] = [[xf - 0.12, zocalo]];
  for (const cx of [...ruedas].sort((a, b) => b - a)) out.push(...pasarrueda(cx, cy, r + 0.06, zocalo));
  out.push([xr + 0.1, zocalo]);
  return out;
}

function modeloSedan(): Modelo {
  const xf = 2.12, xr = -2.16, r = 0.31, ruedas = [1.27, -1.2];
  const arriba: P2[] = [[-2.12, 0.34], [-2.17, 0.5], [-2.17, 0.74], [-2.12, 0.9], [-1.95, 0.97], [-1.42, 1.0], [-1.22, 1.03], [-0.62, 1.39], [-0.32, 1.44], [0.32, 1.43], [0.55, 1.36], [1.02, 1.03], [1.6, 0.93], [1.96, 0.84], [2.09, 0.74], [2.13, 0.56], [2.1, 0.38]];
  return {
    perfil: [...arriba, ...sillaConArcos(xf, xr, 0.26, ruedas, r, 0.31)], ancho: 1.62, xr, xf, cintura: 1.0, techo: 1.44,
    ruedas: { x: ruedas, r, ancho: 0.2 },
    ventanas: [[-1.12, 1.04], [-0.6, 1.35], [-0.3, 1.39], [0.3, 1.38], [0.5, 1.32], [0.93, 1.05]],
    parabrisas: [[1.02, 1.03], [0.55, 1.36]], luneta: [[-1.22, 1.03], [-0.62, 1.39]],
    juntas: [0.98, -0.04, -1.02], parantes: [[-0.09, -0.01]],
    faros: { x: 2.1, y: 0.73, w: 0.42, h: 0.13 }, stops: { x: -2.15, y: 0.8, w: 0.36, h: 0.15 },
  };
}

function modeloHatch(): Modelo {
  const xf = 1.93, xr = -1.98, r = 0.3, ruedas = [1.2, -1.26];
  const arriba: P2[] = [[-1.95, 0.34], [-1.99, 0.5], [-1.99, 0.84], [-1.93, 1.02], [-1.74, 1.36], [-1.5, 1.44], [0.22, 1.44], [0.45, 1.37], [0.95, 1.01], [1.52, 0.91], [1.84, 0.8], [1.93, 0.62], [1.92, 0.38]];
  return {
    perfil: [...arriba, ...sillaConArcos(xf, xr, 0.26, ruedas, r, 0.3)], ancho: 1.6, xr, xf, cintura: 0.98, techo: 1.44,
    ruedas: { x: ruedas, r, ancho: 0.19 },
    ventanas: [[-1.62, 1.03], [-1.55, 1.3], [-1.42, 1.39], [0.2, 1.39], [0.42, 1.33], [0.87, 1.03]],
    parabrisas: [[0.95, 1.01], [0.45, 1.37]], luneta: [[-1.93, 1.02], [-1.74, 1.36]],
    juntas: [0.92, -0.2, -1.2], parantes: [[-0.25, -0.16], [-1.32, -1.2]],
    faros: { x: 1.91, y: 0.74, w: 0.4, h: 0.14 }, stops: { x: -1.98, y: 0.88, w: 0.2, h: 0.3 },
  };
}

function modeloPickup(): Modelo {
  const xf = 2.63, xr = -2.66, r = 0.38, ruedas = [1.6, -1.45];
  const arriba: P2[] = [[-2.62, 0.5], [-2.67, 0.66], [-2.66, 1.06], [-1.0, 1.07], [-0.96, 1.12], [-0.93, 1.76], [-0.8, 1.8], [0.52, 1.8], [0.7, 1.72], [1.27, 1.27], [2.2, 1.15], [2.55, 1.04], [2.63, 0.82], [2.62, 0.56], [2.55, 0.48]];
  return {
    perfil: [...arriba, ...sillaConArcos(xf, xr, 0.44, ruedas, r, 0.38)], ancho: 1.76, xr, xf, cintura: 1.15, techo: 1.8,
    ruedas: { x: ruedas, r, ancho: 0.26 },
    ventanas: [[-0.86, 1.2], [-0.86, 1.72], [0.5, 1.75], [0.66, 1.68], [1.18, 1.22]],
    parabrisas: [[1.27, 1.27], [0.7, 1.72]],
    juntas: [1.2, 0.2, -0.82, -1.0], parantes: [[0.13, 0.24]],
    faros: { x: 2.6, y: 0.98, w: 0.42, h: 0.15 }, stops: { x: -2.66, y: 0.9, w: 0.08, h: 0.32 },
    caja: { x0: -2.58, x1: -1.04, y: 1.0 },
  };
}

type Tipo = 'sedan' | 'hatch' | 'pickup' | 'taxi';
const MODELOS: Partial<Record<Tipo, Modelo>> = {};
function modelo(t: Tipo): Modelo {
  return (MODELOS[t] ??= t === 'sedan' ? modeloSedan() : t === 'pickup' ? modeloPickup() : modeloHatch());
}

interface GeosAuto {
  cuerpo: THREE.BufferGeometry;
  vidrios: THREE.BufferGeometry[];
  negros: THREE.BufferGeometry[];
  calco?: THREE.BufferGeometry[];
}
const GEOS: Partial<Record<Tipo, GeosAuto>> = {};
function geosAuto(t: Tipo): GeosAuto {
  const c = GEOS[t];
  if (c) return c;
  const md = modelo(t);
  const vidrios: THREE.BufferGeometry[] = [geoTramo(md, md.parabrisas)];
  if (md.luneta) vidrios.push(geoTramo(md, md.luneta, 0.86));
  const negros: THREE.BufferGeometry[] = [];
  for (const lado of [1, -1] as const) {
    vidrios.push(geoLateral(md, md.ventanas, lado, 0.003));
    // burlete alrededor del vidrio (marco negro apenas más grande)
    for (const [x0, x1] of md.parantes) negros.push(geoLateral(md, [[x0, md.cintura + 0.02], [x1, md.cintura + 0.02], [x1, md.techo - 0.04], [x0, md.techo - 0.04]], lado, 0.006));
    negros.push(geoLateral(md, [[md.ventanas[0][0] - 0.02, md.cintura + 0.005], [md.ventanas[md.ventanas.length - 1][0] + 0.04, md.cintura + 0.005], [md.ventanas[md.ventanas.length - 1][0] + 0.04, md.cintura + 0.035], [md.ventanas[0][0] - 0.02, md.cintura + 0.035]], lado, 0.006));
    const zocalo = md.perfil.reduce((m, p) => Math.min(m, p[1]), 9) + 0.1;
    for (const x of md.juntas) negros.push(geoLateral(md, [[x - 0.005, zocalo], [x + 0.005, zocalo], [x + 0.005, md.cintura - 0.01], [x - 0.005, md.cintura - 0.01]], lado, 0.003));
    // manijas
    for (const x of md.juntas.slice(0, -1)) negros.push(geoLateral(md, [[x - 0.26, md.cintura - 0.1], [x - 0.1, md.cintura - 0.1], [x - 0.1, md.cintura - 0.07], [x - 0.26, md.cintura - 0.07]], lado, 0.008));
    // moldura/zócalo inferior oscuro
    const ar = md.ruedas.x.slice().sort((a, b) => b - a);
    const rr = md.ruedas.r + 0.08;
    negros.push(geoLateral(md, [[ar[0] - rr, zocalo - 0.08], [ar[1] + rr, zocalo - 0.08], [ar[1] + rr, zocalo + 0.04], [ar[0] - rr, zocalo + 0.04]], lado, 0.004));
  }
  let calco: THREE.BufferGeometry[] | undefined;
  if (t === 'taxi') calco = ([1, -1] as const).map((lado) => geoLateral(md, [[-0.15, 0.45], [0.85, 0.45], [0.85, 0.85], [-0.15, 0.85]], lado, 0.005));
  const res = { cuerpo: geoCarroceria(md), vidrios, negros, calco };
  GEOS[t] = res;
  return res;
}

// ───────────────────────────── Texturas ─────────────────────────────

let texPatente: THREE.CanvasTexture | null = null;
/** Patente Mercosur genérica: fondo blanco, franja azul y caracteres negros. */
function patente() {
  if (texPatente) return texPatente;
  texPatente = textura(lienzo(256, 84, (ctx, w, h) => {
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d3f9a'; ctx.fillRect(0, 0, w, 20);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#111'; ctx.font = 'bold 46px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('AB 123 CD', w / 2, 54);
  }));
  return texPatente;
}

let texSombra: THREE.CanvasTexture | null = null;
/** Sombra de contacto difusa bajo el vehículo (asienta el auto en el piso). */
function sombraContacto() {
  if (texSombra) return texSombra;
  texSombra = textura(lienzo(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.55, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }), false);
  return texSombra;
}

let texTaxi: THREE.CanvasTexture | null = null;
function calcoTaxi() {
  if (texTaxi) return texTaxi;
  texTaxi = textura(lienzo(256, 104, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#111'; ctx.font = 'bold 74px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('0412', w / 2, h / 2 + 4);
  }));
  texTaxi.wrapS = texTaxi.wrapT = THREE.ClampToEdgeWrapping;
  return texTaxi;
}

// ───────────────────────────── Materiales propios ─────────────────────────────

const cacheMats = new Map<string, THREE.Material>();
/** Material compartido por grupo (registrado para que el comparador lo pueda recortar). */
function matGrupo<T extends THREE.Material>(grupo: Grupo, clave: string, crear: () => T): T {
  const k = grupo + '|' + clave;
  let m = cacheMats.get(k) as T | undefined;
  if (!m) { m = crear(); cacheMats.set(k, m); registrarExtra(grupo, m); }
  return m;
}
const pinturaAuto = (color: string) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08 });

// ───────────────────────────── Ruedas ─────────────────────────────

const GEO_RUEDA = new Map<string, { cubierta: THREE.BufferGeometry; llanta: THREE.BufferGeometry }>();
function geoRueda(r: number, ancho: number) {
  const k = r + '|' + ancho;
  const c = GEO_RUEDA.get(k);
  if (c) return c;
  // cubierta: perfil redondeado girado (flancos con balón)
  const a = ancho / 2, ri = r * 0.66;
  const pts = [new THREE.Vector2(ri, -a * 0.9), new THREE.Vector2(r * 0.9, -a), new THREE.Vector2(r * 0.98, -a * 0.8), new THREE.Vector2(r, -a * 0.4), new THREE.Vector2(r, a * 0.4), new THREE.Vector2(r * 0.98, a * 0.8), new THREE.Vector2(r * 0.9, a), new THREE.Vector2(ri, a * 0.9)];
  const cubierta = new THREE.LatheGeometry(pts, 28);
  cubierta.rotateX(Math.PI / 2);
  // llanta: aro + 5 rayos
  const partes: THREE.BufferGeometry[] = [];
  const aro = new THREE.CylinderGeometry(ri, ri * 0.92, a * 1.4, 24, 1, true); aro.rotateX(Math.PI / 2); partes.push(aro);
  const cubo = new THREE.CylinderGeometry(ri * 0.25, ri * 0.28, 0.04, 12); cubo.rotateX(Math.PI / 2); cubo.translate(0, 0, a * 0.55); partes.push(cubo);
  for (let i = 0; i < 5; i++) {
    const rayo = new THREE.BoxGeometry(ri * 0.22, ri * 0.82, 0.035);
    rayo.translate(0, ri * 0.5, a * 0.52);
    rayo.rotateZ((i / 5) * Math.PI * 2);
    partes.push(rayo);
  }
  const fondo = new THREE.CircleGeometry(ri * 0.95, 24); fondo.translate(0, 0, a * 0.1); partes.push(fondo);
  const llanta = mergeSimpleGeos(partes);
  const res = { cubierta, llanta };
  GEO_RUEDA.set(k, res);
  return res;
}
function mergeSimpleGeos(gs: THREE.BufferGeometry[]) {
  const ng = gs.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; });
  const total = ng.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of ng) {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

function Rueda({ p, r, ancho, lado, llantaMat }: { p: V3; r: number; ancho: number; lado: 1 | -1; llantaMat: THREE.Material }) {
  const m = useMat();
  const g = geoRueda(r, ancho);
  return (
    <group position={p} scale={[1, 1, lado]}>
      <mesh geometry={g.cubierta} material={m.goma} castShadow />
      <mesh geometry={g.llanta} material={llantaMat} />
    </group>
  );
}

// ───────────────────────────── Haz de faros ─────────────────────────────

function HazFaros({ x, y = 0.55 }: { x: number; y?: number }) {
  const m = useMat();
  return (
    <mesh position={[x + 4, y, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.conoLuz}>
      <cylinderGeometry args={[1.5, 0.25, 8, 16, 1, true]} />
    </mesh>
  );
}

function Sombra({ largo, ancho }: { largo: number; ancho: number }) {
  const grupo = useGrupo();
  const mat = matGrupo(grupo, 'sombra', () => new THREE.MeshBasicMaterial({ map: sombraContacto(), color: '#000', transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -4 }));
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={mat} renderOrder={1}>
      <planeGeometry args={[largo * 1.12, ancho * 1.35]} />
    </mesh>
  );
}

// ───────────────────────────── Auto ─────────────────────────────

const COLORES_AUTO = ['#7c8286', '#c9ccce', '#eceeee', '#1d1f22', '#6e1c22', '#253f66', '#9a9a92'];
const TIPOS: Tipo[] = ['sedan', 'hatch', 'pickup', 'taxi', 'sedan', 'hatch', 'hatch'];

export const Auto = forwardRef<THREE.Group, { pintura?: number; position?: V3; rotation?: V3; haz?: boolean }>(function Auto(
  { pintura = 0, position, rotation, haz = true },
  ref,
) {
  const m = useMat();
  const grupo = useGrupo();
  const ver = useEscena((s) => s.vehiculos);
  const tipo = TIPOS[pintura % TIPOS.length];
  const md = modelo(tipo);
  const g = geosAuto(tipo);
  const color = tipo === 'taxi' ? '#f2c318' : COLORES_AUTO[pintura % COLORES_AUTO.length];
  const pint = matGrupo(grupo, 'pint' + color, () => pinturaAuto(color));
  const vidrio = matGrupo(grupo, 'vidrioAuto', () => new THREE.MeshPhysicalMaterial({ color: '#06090b', metalness: 0.2, roughness: 0.05, clearcoat: 1, envMapIntensity: 0.9 }));
  const negro = matGrupo(grupo, 'negroMate', () => new THREE.MeshStandardMaterial({ color: '#0c0d0e', roughness: 0.75 }));
  const llanta = matGrupo(grupo, 'llanta', () => new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.9, roughness: 0.28 }));
  const placa = matGrupo(grupo, 'patente', () => new THREE.MeshStandardMaterial({ map: patente(), roughness: 0.5 }));
  const calco = matGrupo(grupo, 'taxi', () => new THREE.MeshStandardMaterial({ map: calcoTaxi(), transparent: true, alphaTest: 0.3, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  const { faros: f, stops: st } = md;
  const W = md.ancho / 2 + BISEL;
  const yR = md.ruedas.r;
  return (
    <group ref={ref} position={position} rotation={rotation} visible={ver}>
      {haz && <HazFaros x={md.xf} y={f.y} />}
      <Sombra largo={md.xf - md.xr} ancho={md.ancho} />
      <mesh geometry={g.cuerpo} material={pint} castShadow receiveShadow />
      {g.vidrios.map((v, i) => <mesh key={'v' + i} geometry={v} material={vidrio} />)}
      {g.negros.map((v, i) => <mesh key={'n' + i} geometry={v} material={negro} />)}
      {g.calco?.map((v, i) => <mesh key={'c' + i} geometry={v} material={calco} />)}
      {/* pasaruedas interiores oscuros (no se ve a través de la carrocería) */}
      {md.ruedas.x.map((x) => <Caja key={'w' + x} p={[x, yR + 0.12, 0]} s={[yR * 2.2, yR * 0.9, md.ancho - 0.35]} m={negro} sombra={false} />)}
      {/* ópticas, parrilla, paragolpes, patentes y espejos */}
      {[1, -1].map((s) => (
        <group key={'o' + s}>
          <Caja p={[f.x + 0.045, f.y, s * (W * 0.82 - f.w / 2)]} s={[0.06, f.h, f.w]} m={m.faroBus} sombra={false} />
          <Caja p={[st.x - 0.045, st.y, s * (W * 0.82 - st.w / 2)]} s={[0.06, st.h, st.w]} m={m.stopBus} sombra={false} />
          <group position={[md.ventanas[md.ventanas.length - 1][0] - 0.05, md.cintura + 0.07, s * (medio(md, 0.9, md.cintura) + 0.09)]}>
            <Caja p={[0, 0, 0]} s={[0.12, 0.11, 0.16]} m={tipo === 'pickup' ? llanta : pint} sombra={false} />
            <Caja p={[-0.061, 0, 0]} s={[0.005, 0.09, 0.13]} m={vidrio} sombra={false} />
          </group>
        </group>
      ))}
      <Caja p={[f.x + 0.04, f.y - 0.06, 0]} s={[0.05, 0.12, W * 2 * 0.82 - 2 * f.w - 0.06]} m={negro} sombra={false} />
      <Caja p={[md.xf + 0.02, yR + 0.12, 0]} s={[0.12, 0.2, W * 1.62]} m={tipo === 'pickup' ? llanta : negro} sombra={false} />
      <Caja p={[md.xr - 0.02, yR + 0.15, 0]} s={[0.12, 0.2, W * 1.62]} m={negro} sombra={false} />
      <Caja p={[md.xf + 0.085, yR + 0.12, 0]} s={[0.006, 0.13, 0.4]} m={placa} sombra={false} />
      <Caja p={[md.xr - 0.085, yR + 0.28, 0]} s={[0.006, 0.13, 0.4]} m={placa} sombra={false} />
      {md.caja && <Caja p={[(md.caja.x0 + md.caja.x1) / 2, md.caja.y + 0.075, 0]} s={[md.caja.x1 - md.caja.x0, 0.01, md.ancho - 0.1]} m={negro} sombra={false} />}
      {md.ruedas.x.flatMap((x) => ([1, -1] as const).map((s) => (
        <Rueda key={x + '_' + s} p={[x, yR, s * (medio(md, x, yR) - md.ruedas.ancho / 2 + 0.03)]} r={yR} ancho={md.ruedas.ancho} lado={s} llantaMat={llanta} />
      )))}
    </group>
  );
});

// ───────────────────────────── Colectivo ─────────────────────────────

const L_BUS = 11.8, W_BUS = 2.5, Y0_BUS = 0.36, H_BUS = 2.86;
const PX = 160; // píxeles por metro en el ploteo lateral
const RUEDAS_BUS = [L_BUS / 2 - 2.45, -L_BUS / 2 + 3.1];

interface Livery { base: string; claro: string; franja: string }
function livery(color: string): Livery {
  const c = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  // amarillos/anaranjados: carrocería amarilla con faja blanca; resto: color pleno con techo y faja claros
  if (hsl.h > 0.1 && hsl.h < 0.2) return { base: '#f0c21c', claro: '#f3f2ec', franja: '#1b4fa0' };
  return { base: color, claro: '#f1efe9', franja: '#1d1d1f' };
}

/** Ploteo lateral del colectivo: ventanillas con burlete, puertas, pasaruedas, faja y suciedad. */
function texLateral(lv: Livery, linea: string, ladoPuertas: boolean) {
  // del lado de las puertas (+z) el frente queda a la derecha del ploteo; del otro lado, a la izquierda
  const espejo = !ladoPuertas;
  const W = Math.round(L_BUS * PX), H = Math.round(H_BUS * PX);
  const X = (m: number) => (m + L_BUS / 2) * PX; // x de mundo (frente +) → px (frente a la derecha; espejado del otro lado)
  const Y = (m: number) => H - m * PX; // altura desde la base de la carrocería
  const color = lienzo(W, H, (ctx) => {
    if (espejo) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = lv.base; ctx.fillRect(0, 0, W, H);
    // techo y faldón superior claros
    ctx.fillStyle = lv.claro; ctx.fillRect(0, 0, W, Y(2.5));
    // faja decorativa bajo las ventanillas
    ctx.fillStyle = lv.claro; ctx.fillRect(0, Y(1.2), W, 0.16 * PX);
    ctx.fillStyle = lv.franja; ctx.fillRect(0, Y(1.02), W, 0.07 * PX);
    // ventanillas
    const vent = (x0: number, x1: number, y0: number, y1: number) => {
      ctx.fillStyle = '#0d0f12'; ctx.beginPath(); ctx.roundRect(X(x0) - 5, Y(y1) - 5, (x1 - x0) * PX + 10, (y1 - y0) * PX + 10, 14); ctx.fill();
      const g = ctx.createLinearGradient(0, Y(y1), 0, Y(y0));
      g.addColorStop(0, '#5c6670'); g.addColorStop(0.35, '#1f262d'); g.addColorStop(1, '#121519');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(X(x0), Y(y1), (x1 - x0) * PX, (y1 - y0) * PX, 10); ctx.fill();
      // corredizas superiores
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X(x0), Y(y1 - 0.32), (x1 - x0) * PX, 3);
    };
    const puertas = ladoPuertas ? [[L_BUS / 2 - 1.35, L_BUS / 2 - 0.3], [-0.3, 0.85]] : [];
    const huecos = ladoPuertas ? puertas : [[L_BUS / 2 - 1.3, L_BUS / 2 - 0.3]];
    let x = -L_BUS / 2 + 0.35;
    const fin = L_BUS / 2 - 0.3;
    while (x < fin - 0.2) {
      let x1 = Math.min(x + 1.35, fin);
      const h = huecos.find(([a, b]) => x1 > a && x < b);
      if (h) { if (h[0] - x > 0.4) vent(x, h[0] - 0.08, 1.28, 2.42); x = h[1] + 0.08; continue; }
      vent(x, x1 - 0.08, 1.28, 2.42);
      x = x1;
    }
    if (!ladoPuertas) vent(L_BUS / 2 - 1.3, L_BUS / 2 - 0.35, 1.28, 2.42); // ventanilla del conductor
    // puertas plegadizas vidriadas
    for (const [a, b] of puertas) {
      ctx.fillStyle = '#0d0f12'; ctx.fillRect(X(a), Y(2.62), (b - a) * PX, 2.5 * PX);
      for (const [p0, p1] of [[a + 0.06, (a + b) / 2 - 0.03], [(a + b) / 2 + 0.03, b - 0.06]]) {
        const g = ctx.createLinearGradient(0, Y(2.55), 0, Y(0.2));
        g.addColorStop(0, '#56616b'); g.addColorStop(0.4, '#1d242a'); g.addColorStop(1, '#14181c');
        ctx.fillStyle = g; ctx.fillRect(X(p0), Y(2.55), (p1 - p0) * PX, 2.35 * PX);
        ctx.fillStyle = lv.base; ctx.fillRect(X(p0), Y(1.15), (p1 - p0) * PX, 0.08 * PX);
      }
    }
    // pasarruedas
    for (const cx of RUEDAS_BUS) {
      ctx.fillStyle = '#0a0a0b'; ctx.beginPath(); ctx.arc(X(cx), Y(0.14), 0.66 * PX, Math.PI, 0); ctx.fill();
    }
    // número de línea y tapa de motor / rejillas
    ctx.fillStyle = lv.franja === '#1d1d1f' ? '#ffffff' : '#1b2a55'; ctx.font = `bold ${0.42 * PX}px Arial, sans-serif`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const xt = X(ladoPuertas ? 2.2 : 3.0);
    ctx.fillText(linea, espejo ? W - xt : xt, Y(0.72));
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < 6; i++) ctx.fillRect(X(-L_BUS / 2 + 0.5), Y(0.9 - i * 0.07), 0.9 * PX, 4);
    // juntas de paneles
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let xm = -L_BUS / 2 + 1.5; xm < L_BUS / 2 - 1.5; xm += 1.45) ctx.fillRect(X(xm), Y(1.2), 2, 0.95 * PX);
    // suciedad y polvo abajo (calles de Jujuy)
    const s = ctx.createLinearGradient(0, Y(0.9), 0, H);
    s.addColorStop(0, 'rgba(90,78,60,0)'); s.addColorStop(1, 'rgba(90,78,60,0.55)');
    ctx.fillStyle = s; ctx.fillRect(0, Y(0.9), W, 0.9 * PX);
  });
  const rough = lienzo(256, 64, (ctx, w, h) => {
    // G = rugosidad, B = metalicidad (ventanillas brillantes, chapa satinada)
    ctx.fillStyle = 'rgb(0,110,60)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgb(0,18,170)'; ctx.fillRect(0, h - (2.42 / H_BUS) * h, w, ((2.42 - 1.28) / H_BUS) * h);
  });
  return { map: textura(color), rough: textura(rough, false) };
}

/** Frente del colectivo: parabrisas partido, ópticas dobles, parrilla y paragolpes. */
function texFrente(lv: Livery) {
  const W = Math.round(W_BUS * PX), H = Math.round(H_BUS * PX);
  const c = lienzo(W, H, (ctx) => {
    ctx.fillStyle = lv.base; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = lv.claro; ctx.fillRect(0, 0, W, 0.4 * PX);
    // parabrisas en dos paños
    ctx.fillStyle = '#0c0e10'; ctx.beginPath(); ctx.roundRect(0.08 * PX, 0.4 * PX, W - 0.16 * PX, 1.5 * PX, 18); ctx.fill();
    for (const [a, b] of [[0.14, 1.22], [1.28, 2.36]]) {
      const g = ctx.createLinearGradient(0, 0.42 * PX, 0, 1.88 * PX);
      g.addColorStop(0, '#6b7681'); g.addColorStop(0.45, '#262e36'); g.addColorStop(1, '#171b20');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(a * PX, 0.46 * PX, (b - a) * PX, 1.38 * PX, 12); ctx.fill();
    }
    // limpiaparabrisas
    ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 5;
    for (const x0 of [0.5, 1.6]) { ctx.beginPath(); ctx.moveTo(x0 * PX, 1.82 * PX); ctx.lineTo((x0 + 0.55) * PX, 1.25 * PX); ctx.stroke(); }
    // franja y parrilla
    ctx.fillStyle = lv.franja; ctx.fillRect(0, 1.98 * PX, W, 0.06 * PX);
    ctx.fillStyle = '#1a1b1d'; ctx.fillRect(0.75 * PX, 2.12 * PX, 1.0 * PX, 0.34 * PX);
    ctx.fillStyle = '#333'; for (let i = 0; i < 6; i++) ctx.fillRect(0.78 * PX, (2.15 + i * 0.05) * PX, 0.94 * PX, 3);
    // ópticas dobles (las luces emisivas van en 3D)
    ctx.fillStyle = '#20252a';
    for (const x0 of [0.12, 1.9]) { ctx.beginPath(); ctx.roundRect(x0 * PX, 2.12 * PX, 0.48 * PX, 0.2 * PX, 8); ctx.fill(); }
    // paragolpes y suciedad
    ctx.fillStyle = '#18191b'; ctx.fillRect(0, 2.56 * PX, W, 0.3 * PX);
    const s = ctx.createLinearGradient(0, 2.2 * PX, 0, H);
    s.addColorStop(0, 'rgba(90,78,60,0)'); s.addColorStop(1, 'rgba(90,78,60,0.45)');
    ctx.fillStyle = s; ctx.fillRect(0, 2.2 * PX, W, 0.66 * PX);
  });
  return textura(c);
}

function texCola(lv: Livery, linea: string) {
  const W = Math.round(W_BUS * PX), H = Math.round(H_BUS * PX);
  const c = lienzo(W, H, (ctx) => {
    ctx.fillStyle = lv.base; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = lv.claro; ctx.fillRect(0, 0, W, 0.4 * PX);
    ctx.fillStyle = '#0c0e10'; ctx.beginPath(); ctx.roundRect(0.3 * PX, 0.5 * PX, W - 0.6 * PX, 0.8 * PX, 14); ctx.fill();
    ctx.fillStyle = '#1e252c'; ctx.beginPath(); ctx.roundRect(0.36 * PX, 0.56 * PX, W - 0.72 * PX, 0.68 * PX, 10); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < 9; i++) ctx.fillRect(0.6 * PX, (1.55 + i * 0.06) * PX, W - 1.2 * PX, 4);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${0.36 * PX}px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(linea, W / 2, 2.25 * PX);
    ctx.fillStyle = '#18191b'; ctx.fillRect(0, 2.56 * PX, W, 0.3 * PX);
  });
  return textura(c);
}

export const Colectivo = forwardRef<THREE.Group, { linea?: string; destino?: string; color?: string; position?: V3; rotation?: V3 }>(
  function Colectivo({ linea = '15', destino = 'CENTRO', color = '#C62828', position, rotation }, ref) {
    const m = useMat();
    const grupo = useGrupo();
    const ver = useEscena((s) => s.vehiculos);
    const cartel = useCartel(`${linea}  ${destino}`, '#ffb020', '#0b0b0b', 1024, 96);
    const mats = useMemo(() => {
      const lv = livery(color);
      const k = `${color}|${linea}`;
      const lado = (puertas: boolean) => matGrupo(grupo, `busLado${puertas}|${k}`, () => {
        const t = texLateral(lv, linea, puertas);
        return new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, metalnessMap: t.rough, roughness: 1, metalness: 1, envMapIntensity: 1.2 });
      });
      return {
        chapa: matGrupo(grupo, 'busChapa' + lv.claro, () => new THREE.MeshPhysicalMaterial({ color: lv.claro, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 })),
        base: matGrupo(grupo, 'busBase' + lv.base, () => new THREE.MeshPhysicalMaterial({ color: lv.base, metalness: 0.3, roughness: 0.4, clearcoat: 0.6 })),
        puertas: lado(true), ciego: lado(false),
        frente: matGrupo(grupo, 'busFrente' + k, () => new THREE.MeshStandardMaterial({ map: texFrente(lv), roughness: 0.35, metalness: 0.3 })),
        cola: matGrupo(grupo, 'busCola' + k, () => new THREE.MeshStandardMaterial({ map: texCola(lv, linea), roughness: 0.45, metalness: 0.2 })),
        llanta: matGrupo(grupo, 'llantaBus', () => new THREE.MeshStandardMaterial({ color: '#c9cdd2', metalness: 0.9, roughness: 0.3 })),
        negro: matGrupo(grupo, 'negroMate', () => new THREE.MeshStandardMaterial({ color: '#0c0d0e', roughness: 0.75 })),
      };
    }, [color, linea, grupo]);
    const L = L_BUS, W = W_BUS, H = H_BUS, y0 = Y0_BUS;
    return (
      <group ref={ref} position={position} rotation={rotation} visible={ver}>
        <HazFaros x={L / 2} y={0.62} />
        <Sombra largo={L} ancho={W} />
        <RoundedBox args={[L, H, W]} radius={0.12} smoothness={3} position={[0, y0 + H / 2, 0]} material={mats.chapa} castShadow receiveShadow />
        {/* ploteos laterales, frente y cola (apenas despegados de la chapa) */}
        <mesh position={[0, y0 + H / 2 - 0.02, W / 2 + 0.004]} material={mats.puertas}>
          <planeGeometry args={[L - 0.16, H - 0.1]} />
        </mesh>
        <mesh position={[0, y0 + H / 2 - 0.02, -W / 2 - 0.004]} rotation={[0, Math.PI, 0]} material={mats.ciego}>
          <planeGeometry args={[L - 0.16, H - 0.1]} />
        </mesh>
        <mesh position={[L / 2 + 0.004, y0 + H / 2 - 0.02, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.frente}>
          <planeGeometry args={[W - 0.12, H - 0.1]} />
        </mesh>
        <mesh position={[-L / 2 - 0.004, y0 + H / 2 - 0.02, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.cola}>
          <planeGeometry args={[W - 0.12, H - 0.1]} />
        </mesh>
        {/* cartel de recorrido en LED y caja */}
        <Caja p={[L / 2 + 0.02, y0 + H - 0.22, 0]} s={[0.05, 0.3, W - 0.4]} m={mats.negro} sombra={false} />
        <mesh position={[L / 2 + 0.047, y0 + H - 0.22, 0]} rotation={[0, Math.PI / 2, 0]} material={cartel}>
          <planeGeometry args={[W - 0.5, 0.22]} />
        </mesh>
        {/* ópticas delanteras, giros y stops */}
        {[1, -1].map((s) => (
          <group key={'l' + s}>
            {[0.12, -0.12].map((dz) => (
              <Caja key={dz} p={[L / 2 + 0.03, y0 + 0.62, s * (W / 2 - 0.4) + dz]} s={[0.04, 0.14, 0.18]} m={m.faroBus} sombra={false} />
            ))}
            <Caja p={[-L / 2 - 0.03, y0 + 0.6, s * (W / 2 - 0.22)]} s={[0.04, 0.5, 0.16]} m={m.stopBus} sombra={false} />
          </group>
        ))}
        {/* paragolpes */}
        <Caja p={[L / 2 + 0.05, y0 + 0.14, 0]} s={[0.12, 0.26, W - 0.04]} m={mats.negro} sombra={false} />
        <Caja p={[-L / 2 - 0.05, y0 + 0.14, 0]} s={[0.12, 0.26, W - 0.04]} m={mats.negro} sombra={false} />
        {/* espejos tipo "orejas" */}
        {[1, -1].map((s) => (
          <group key={'e' + s} position={[L / 2 + 0.05, y0 + H - 0.4, s * (W / 2 + 0.05)]}>
            <Caja p={[0.18, 0.08, s * 0.05]} s={[0.36, 0.035, 0.035]} m={mats.negro} sombra={false} />
            <Caja p={[0.34, -0.25, s * 0.08]} s={[0.07, 0.5, 0.24]} m={mats.negro} sombra={false} />
          </group>
        ))}
        {/* escotillas del techo */}
        {[-2.5, 1.8].map((x) => <Caja key={x} p={[x, y0 + H + 0.04, 0]} s={[0.9, 0.08, 0.9]} m={m.plasticoGris} />)}
        {/* pasaruedas interiores y ruedas (traseras duales) */}
        {RUEDAS_BUS.map((x) => <Caja key={'w' + x} p={[x, 0.62, 0]} s={[1.15, 0.5, W - 0.3]} m={mats.negro} sombra={false} />)}
        {([1, -1] as const).flatMap((s) => [
          <Rueda key={'f' + s} p={[RUEDAS_BUS[0], 0.5, s * (W / 2 - 0.12)]} r={0.5} ancho={0.3} lado={s} llantaMat={mats.llanta} />,
          <Rueda key={'t' + s} p={[RUEDAS_BUS[1], 0.5, s * (W / 2 - 0.12)]} r={0.5} ancho={0.3} lado={s} llantaMat={mats.llanta} />,
          <Rueda key={'ti' + s} p={[RUEDAS_BUS[1], 0.5, s * (W / 2 - 0.44)]} r={0.5} ancho={0.3} lado={s} llantaMat={mats.negro} />,
        ])}
      </group>
    );
  },
);
