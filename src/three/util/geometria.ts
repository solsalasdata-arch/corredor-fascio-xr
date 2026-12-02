import * as THREE from 'three';

/** Escala las UV de una geometría por cara para que la textura se repita cada `escala` metros. */
export function cajaMundo(w: number, h: number, d: number, escala = 1): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Orden de caras de BoxGeometry: +x, -x, +y, -y, +z, -z (4 vértices c/u)
  const dims: [number, number][] = [
    [d, h], [d, h], [w, d], [w, d], [w, h], [w, h],
  ];
  for (let cara = 0; cara < 6; cara++) {
    const [su, sv] = dims[cara];
    for (let v = 0; v < 4; v++) {
      const i = cara * 4 + v;
      uv.setXY(i, (uv.getX(i) * su) / escala, (uv.getY(i) * sv) / escala);
    }
  }
  uv.needsUpdate = true;
  return g;
}

/** Plano horizontal (XZ) con UV en metros/escala. */
export function planoMundo(w: number, d: number, escala = 1): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / escala, (uv.getY(i) * d) / escala);
  uv.needsUpdate = true;
  return g;
}

/** Random determinístico (mulberry32) para que la escena sea siempre igual. */
export function aleatorio(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const suave = (t: number) => t * t * (3 - 2 * t);
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
