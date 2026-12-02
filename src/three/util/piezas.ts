/** Rectángulo en planta [x0, x1] × [z0, z1]. */
export interface Rect { x0: number; x1: number; z0: number; z1: number }

/** Divide un rectángulo en piezas que evitan los huecos (rampas, cazuelas, etc.). */
export function restarHuecos(base: Rect, huecos: Rect[]): Rect[] {
  const hs = huecos
    .map((h) => ({ x0: Math.max(h.x0, base.x0), x1: Math.min(h.x1, base.x1), z0: Math.max(h.z0, base.z0), z1: Math.min(h.z1, base.z1) }))
    .filter((h) => h.x1 > h.x0 && h.z1 > h.z0);
  const xs = [...new Set([base.x0, base.x1, ...hs.flatMap((h) => [h.x0, h.x1])])].sort((a, b) => a - b);
  const out: Rect[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1];
    const cortes = hs.filter((h) => h.x0 <= x0 && h.x1 >= x1).sort((a, b) => a.z0 - b.z0);
    let z = base.z0;
    for (const h of cortes) {
      if (h.z0 > z) out.push({ x0, x1, z0: z, z1: h.z0 });
      z = Math.max(z, h.z1);
    }
    if (z < base.z1) out.push({ x0, x1, z0: z, z1: base.z1 });
  }
  return out;
}
