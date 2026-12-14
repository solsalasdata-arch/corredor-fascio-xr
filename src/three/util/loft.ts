import * as THREE from 'three';

/**
 * Carrocerías "lofteadas": una superficie continua que recorre el vehículo de cola a frente
 * barriendo una sección transversal (piso, costado abombado, hombro, invernadero y techo).
 * Cada estación toma su alto, ancho, línea de cintura y piso de curvas de perfil, así salen solos
 * el capot con bombé, los pasaruedas, el parabrisas inclinado y el frente redondeado en planta.
 *
 * También permite proyectar calcos (ópticas, patentes, juntas de puertas, vidrios) sobre la
 * superficie, para que acompañen su curvatura en vez de flotar como placas planas.
 */

export type Curva = [number, number][];

/** Interpolación lineal de una curva (x creciente), con extremos fijos. */
export function evalCurva(c: Curva, x: number) {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (x <= c[i][0]) {
      const [x0, y0] = c[i - 1], [x1, y1] = c[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return c[c.length - 1][1];
}

/** Puntos de control de la sección: [factor de medio ancho, altura normalizada, parámetro v]. */
export type Control = [number, number, number];

export interface DefCuerpo {
  xr: number;
  xf: number;
  /** Separación entre estaciones (m). */
  paso?: number;
  /** Medio ancho máximo en x. */
  hw: (x: number) => number;
  /** Altura del techo / capot sobre el eje. */
  techo: (x: number) => number;
  /** Altura de la línea de cintura (arranque del invernadero). */
  cintura: (x: number) => number;
  /** Altura del piso exterior (zócalo, pasaruedas, paragolpes). */
  piso: (x: number) => number;
  /** Sección inferior: del centro del piso al hombro (altura normalizada entre piso y cintura). */
  inferior: Control[];
  /** Sección superior: del hombro al centro del techo (altura normalizada entre cintura y techo). Puede depender de x. */
  superior: (x: number) => Control[];
  /** Subdivisiones por tramo de control. */
  sub?: number;
  /** Suavizado de las curvas de perfil a lo largo de x (pasadas). */
  suavizado?: number;
}

/** Información de cada punto del anillo para decidir materiales y UV. */
export interface PuntoAnillo { region: 0 | 1; v: number; lado: 1 | -1 }

export interface Cuerpo {
  def: DefCuerpo;
  xs: number[];
  /** Por estación: puntos del lado +z, del centro del piso al centro del techo. */
  lados: THREE.Vector2[][];
  meta: PuntoAnillo[];
  /** Cantidad de puntos del lado (incluye centro del piso y centro del techo). */
  nLado: number;
  /** Medio ancho del costado a la altura y, en x. */
  zLado(x: number, y: number): number;
  /** x del frente (+1) o de la cola (-1) a la altura y y apartamiento z. */
  xExtremo(y: number, z: number, frente: 1 | -1): number;
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Remuestrea controles (z, y, v) con Catmull-Rom (sin cruzar el primer/último punto). */
function remuestrear(ctrl: [number, number, number][], sub: number) {
  const out: [number, number, number][] = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i++) {
    const a = ctrl[Math.max(0, i - 1)], b = ctrl[i], c = ctrl[i + 1], d = ctrl[Math.min(n - 1, i + 2)];
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      out.push([catmull(a[0], b[0], c[0], d[0], t), catmull(a[1], b[1], c[1], d[1], t), b[2] + (c[2] - b[2]) * t]);
    }
  }
  out.push(ctrl[n - 1]);
  return out;
}

export function crearCuerpo(def: DefCuerpo): Cuerpo {
  const paso = def.paso ?? 0.04, sub = def.sub ?? 4;
  const n = Math.max(2, Math.round((def.xf - def.xr) / paso));
  const xs = Array.from({ length: n + 1 }, (_, i) => def.xr + ((def.xf - def.xr) * i) / n);
  // perfiles muestreados y suavizados a lo largo de x (quita quiebres de las polilíneas)
  const muestrear = (f: (x: number) => number) => {
    let a = xs.map(f);
    for (let p = 0; p < (def.suavizado ?? 2); p++) a = a.map((v, i) => (i === 0 || i === n ? v : (a[i - 1] + 2 * v + a[i + 1]) / 4));
    return a;
  };
  const T = muestrear(def.techo), P = muestrear(def.piso), H = xs.map(def.hw);
  const C = muestrear(def.cintura).map((c, i) => Math.min(c, T[i] - 0.02));
  const lados: THREE.Vector2[][] = [];
  let meta: PuntoAnillo[] = [];
  xs.forEach((x, i) => {
    const hw = H[i], yb = Math.min(P[i], C[i] - 0.01), c = C[i], t = T[i];
    const inf = remuestrear(def.inferior.map(([zf, yn, v]) => [zf * hw, yb + yn * (c - yb), v]), sub);
    const sup = remuestrear(def.superior(x).map(([zf, yn, v]) => [zf * hw, c + yn * (t - c), v]), sub);
    const pts = [...inf, ...sup.slice(1)];
    lados.push(pts.map(([z, y]) => new THREE.Vector2(Math.max(0, z), y)));
    if (i === 0) meta = pts.map((p, k) => ({ region: k < inf.length - 1 ? 0 : 1, v: p[2], lado: 1 }));
  });
  const nLado = lados[0].length;

  const zEn = (pts: THREE.Vector2[], y: number) => {
    // el costado sube monótono desde el piso hasta el techo: primer cruce con z apreciable
    let mejor = -1;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      if ((y - a.y) * (y - b.y) <= 0 && a.y !== b.y) {
        const z = a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
        if (z > mejor) mejor = z;
      }
    }
    return mejor;
  };
  const idx = (x: number) => {
    const f = ((x - def.xr) / (def.xf - def.xr)) * n;
    const i = Math.max(0, Math.min(n - 1, Math.floor(f)));
    return { i, t: Math.max(0, Math.min(1, f - i)) };
  };
  return {
    def, xs, lados, meta, nLado,
    zLado(x, y) {
      const { i, t } = idx(x);
      return Math.max(0, zEn(lados[i], y)) * (1 - t) + Math.max(0, zEn(lados[i + 1], y)) * t;
    },
    xExtremo(y, z, frente) {
      const az = Math.max(Math.abs(z), 0.002);
      let prev = frente > 0 ? n : 0;
      let zPrev = zEn(lados[prev], y);
      if (zPrev >= az) return xs[prev];
      for (let k = 1; k <= n; k++) {
        const i = frente > 0 ? n - k : k;
        const zi = zEn(lados[i], y);
        if (zi >= az) {
          if (zPrev < 0) {
            // la estación anterior no llega a esta altura: interpolar por el alto del borde superior
            const ya = lados[prev][lados[prev].length - 1].y, yb = lados[i][lados[i].length - 1].y;
            const t = Math.max(0, Math.min(1, (y - ya) / (yb - ya || 1)));
            return xs[prev] + (xs[i] - xs[prev]) * t;
          }
          const t = (az - zPrev) / (zi - zPrev || 1);
          return xs[prev] + (xs[i] - xs[prev]) * t;
        }
        prev = i; zPrev = zi;
      }
      return xs[Math.floor(n / 2)];
    },
  };
}

/**
 * Malla de la carrocería. `clasificar` asigna cada cuadrilátero a un grupo de material según
 * su x, la región (0 = costado bajo la cintura, 1 = invernadero/techo), el parámetro v y el lado.
 * `uv` (opcional) da coordenadas de textura por vértice.
 */
export function geoCuerpo(
  cu: Cuerpo,
  clasificar: (x: number, p: PuntoAnillo, y: number) => number,
  uv?: (x: number, y: number, z: number, p: PuntoAnillo) => [number, number],
) {
  const { xs, lados, meta, nLado } = cu;
  // anillo: techo(-z) → piso → techo(+z); el centro del techo se comparte
  const anillo: { k: number; s: 1 | -1 }[] = [];
  for (let k = nLado - 1; k >= 1; k--) anillo.push({ k, s: -1 });
  for (let k = 0; k < nLado - 1; k++) anillo.push({ k, s: 1 });
  const R = anillo.length;
  const pos: number[] = [], uvs: number[] = [];
  xs.forEach((x, i) => {
    for (const { k, s } of anillo) {
      const p = lados[i][k];
      pos.push(x, p.y, s * p.x);
      if (uv) uvs.push(...uv(x, p.y, s * p.x, { ...meta[k], lado: s }));
    }
  });
  const grupos = new Map<number, number[]>();
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < R; j++) {
      const j2 = (j + 1) % R;
      const a = i * R + j, b = (i + 1) * R + j, c = (i + 1) * R + j2, d = i * R + j2;
      const { k, s } = anillo[j], { k: k2 } = anillo[j2];
      const km = s > 0 ? k : k2; // punto "de abajo" del tramo
      const xm = (xs[i] + xs[i + 1]) / 2;
      const ym = (lados[i][k].y + lados[i][k2].y) / 2;
      const pm = { ...meta[km], v: (meta[k].v + meta[k2].v) / 2, lado: s };
      const g = clasificar(xm, pm, ym);
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g)!.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const index: number[] = [];
  [...grupos.keys()].sort((a, b) => a - b).forEach((g) => {
    const arr = grupos.get(g)!;
    geo.addGroup(index.length, arr.length, g);
    index.push(...arr);
  });
  geo.setIndex(index);
  geo.computeVertexNormals();
  // que las caras miren hacia afuera (comprobado en el costado +z a media altura)
  const nrm = geo.attributes.normal as THREE.BufferAttribute;
  const mid = Math.floor(xs.length / 2) * R + anillo.findIndex((a) => a.s > 0 && meta[a.k].region === 0 && lados[0][a.k].x > 0) + 2;
  if (nrm.getZ(mid) < 0) {
    const ix = geo.index!.array as Uint32Array | Uint16Array;
    for (let t = 0; t < ix.length; t += 3) { const tmp = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = tmp; }
    geo.computeVertexNormals();
  }
  return geo;
}

/** Calco sobre el costado `lado`: rectángulo [x0,x1]×[y0,y1] pegado a la carrocería. */
export function calcoLado(cu: Cuerpo, x0: number, x1: number, y0: number, y1: number, lado: 1 | -1, despegue = 0.004, segX = 8, segY = 4) {
  const g = new THREE.PlaneGeometry(1, 1, segX, segY);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;
    // lado -z: se mira desde -z, el frente (+x) queda a la izquierda del calco
    const x = lado > 0 ? x0 + (x1 - x0) * u : x1 - (x1 - x0) * u;
    const y = y0 + (y1 - y0) * v;
    p.setXYZ(i, x, y, lado * (cu.zLado(x, y) + despegue));
  }
  g.computeVertexNormals();
  if ((g.attributes.normal as THREE.BufferAttribute).getZ(0) * lado < 0) {
    const ix = g.index!.array as Uint16Array;
    for (let t = 0; t < ix.length; t += 3) { const tmp = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = tmp; }
    g.computeVertexNormals();
  }
  return g;
}

/** Calco en el frente (+1) o la cola (-1): rectángulo [z0,z1]×[y0,y1] visto desde afuera. */
export function calcoExtremo(cu: Cuerpo, z0: number, z1: number, y0: number, y1: number, frente: 1 | -1, despegue = 0.004, segZ = 8, segY = 4) {
  const g = new THREE.PlaneGeometry(1, 1, segZ, segY);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;
    // visto desde adelante (+x), +z queda a la izquierda; desde atrás, a la derecha
    const z = frente > 0 ? z1 - (z1 - z0) * u : z0 + (z1 - z0) * u;
    const y = y0 + (y1 - y0) * v;
    p.setXYZ(i, cu.xExtremo(y, z, frente) + frente * despegue, y, z);
  }
  g.computeVertexNormals();
  if ((g.attributes.normal as THREE.BufferAttribute).getX(Math.floor(p.count / 2)) * frente < 0) {
    const ix = g.index!.array as Uint16Array;
    for (let t = 0; t < ix.length; t += 3) { const tmp = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = tmp; }
    g.computeVertexNormals();
  }
  return g;
}

/** Medio ancho con frente y cola redondeados en planta (superelipse en los extremos). */
export function planta(xr: number, xf: number, ancho: number, radioF: number, radioR: number, nF = 2.6, nR = 2.6, conicidad = 0.97) {
  return (x: number) => {
    const base = (ancho / 2) * (conicidad + ((1 - conicidad) * (x - xr)) / (xf - xr));
    if (x > xf - radioF) { const t = Math.min(1, (x - (xf - radioF)) / radioF); return base * Math.pow(Math.max(0, 1 - Math.pow(t, nF)), 1 / nF); }
    if (x < xr + radioR) { const t = Math.min(1, (xr + radioR - x) / radioR); return base * Math.pow(Math.max(0, 1 - Math.pow(t, nR)), 1 / nR); }
    return base;
  };
}

/** Piso exterior con pasaruedas recortados (arcos sobre cada rueda). */
export function pisoConArcos(base: Curva, ruedas: number[], cy: number, r: number) {
  return (x: number) => {
    let y = evalCurva(base, x);
    for (const cx of ruedas) {
      const d = Math.abs(x - cx);
      if (d < r) y = Math.max(y, cy + Math.sqrt(r * r - d * d));
    }
    return y;
  };
}
