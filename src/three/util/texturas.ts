import * as THREE from 'three';
import { aleatorio } from './geometria';

type Dibujo = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export function lienzo(w: number, h: number, dibujo: Dibujo): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  dibujo(c.getContext('2d')!, w, h);
  return c;
}

export function textura(c: HTMLCanvasElement, color = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function granos(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, semilla: number, tono: (r: () => number) => string, tam = 2) {
  const r = aleatorio(semilla);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = tono(r);
    const s = 0.5 + r() * tam;
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}

const gris = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;

// ───────────────────────────── Asfalto ─────────────────────────────
export function texAsfalto(rojizo = false) {
  const base = rojizo ? '#7a3a33' : '#3b3c3f';
  const color = lienzo(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    granos(ctx, w, h, 26000, rojizo ? 7 : 3, (r) => (rojizo ? `rgba(${120 + r() * 60},${50 + r() * 30},${45 + r() * 25},0.55)` : gris(40 + r() * 70, 0.55)));
    const r = aleatorio(11);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = gris(rojizo ? 0 : 20, 0.08);
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, 30 + r() * 80, 20 + r() * 50, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const bump = lienzo(256, 256, (ctx, w, h) => {
    ctx.fillStyle = gris(128);
    ctx.fillRect(0, 0, w, h);
    granos(ctx, w, h, 9000, 5, (r) => gris(60 + r() * 160));
  });
  return { map: textura(color), bumpMap: textura(bump, false) };
}

// ───────────────────────────── Hormigón ─────────────────────────────
export function texHormigon(tono = 168) {
  const color = lienzo(256, 256, (ctx, w, h) => {
    ctx.fillStyle = gris(tono);
    ctx.fillRect(0, 0, w, h);
    granos(ctx, w, h, 7000, 21, (r) => gris(tono - 30 + r() * 60, 0.35));
  });
  return { map: textura(color) };
}

// ───────────────────────────── Veredas ─────────────────────────────
/** Vereda existente: baldosa calcárea 40×40 gastada con roturas (textura = 1.2 m). */
export function texVeredaVieja() {
  const color = lienzo(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9d988f';
    ctx.fillRect(0, 0, w, h);
    const r = aleatorio(31);
    const n = 3;
    const s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = 135 + r() * 30;
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        ctx.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
        // vainillas típicas de baldosa
        ctx.fillStyle = 'rgba(80,75,70,0.18)';
        for (let k = 1; k < 6; k++) ctx.fillRect(i * s + 3, j * s + (k * s) / 6, s - 6, 4);
        if (r() < 0.35) {
          ctx.strokeStyle = 'rgba(40,38,35,0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          let x = i * s + r() * s, y = j * s;
          ctx.moveTo(x, y);
          for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += s / 6; ctx.lineTo(x, y); }
          ctx.stroke();
        }
        if (r() < 0.15) {
          ctx.fillStyle = '#6f6a62';
          ctx.fillRect(i * s + 10 + r() * 40, j * s + 10 + r() * 40, 50 + r() * 60, 40 + r() * 60);
        }
      }
    granos(ctx, w, h, 9000, 33, (rr) => `rgba(60,55,50,${rr() * 0.25})`);
  });
  const bump = lienzo(256, 256, (ctx, w, h) => {
    ctx.fillStyle = gris(160);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = gris(40);
    for (let i = 0; i <= 3; i++) { ctx.fillRect((i * w) / 3 - 2, 0, 4, h); ctx.fillRect(0, (i * h) / 3 - 2, w, 4); }
  });
  return { map: textura(color), bumpMap: textura(bump, false) };
}

/** Vereda nueva: adoquín de granito claro 60×30 en traba (textura = 1.2 m). */
export function texVeredaNueva() {
  const color = lienzo(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8e8a84';
    ctx.fillRect(0, 0, w, h);
    const r = aleatorio(41);
    const fil = 4, col = 2;
    const fh = h / fil, cw = w / col;
    for (let j = 0; j < fil; j++)
      for (let i = -1; i <= col; i++) {
        const off = j % 2 ? cw / 2 : 0;
        const v = 196 + r() * 22;
        ctx.fillStyle = `rgb(${v},${v - 5},${v - 12})`;
        ctx.fillRect(i * cw + off + 2, j * fh + 2, cw - 4, fh - 4);
      }
    granos(ctx, w, h, 16000, 43, (rr) => gris(150 + rr() * 80, 0.35), 1.5);
  });
  const bump = lienzo(256, 256, (ctx, w, h) => {
    ctx.fillStyle = gris(170);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = gris(60);
    const fh = h / 4, cw = w / 2;
    for (let j = 0; j < 4; j++) {
      ctx.fillRect(0, j * fh - 1, w, 2);
      const off = j % 2 ? cw / 2 : 0;
      for (let i = -1; i <= 2; i++) ctx.fillRect(i * cw + off - 1, j * fh, 2, fh);
    }
  });
  return { map: textura(color), bumpMap: textura(bump, false) };
}

/** Baldosa podotáctil: 'guia' (barras) o 'alerta' (botones). Textura = 0.4 m. */
export function texPodotactil(tipo: 'guia' | 'alerta') {
  const dibujar = (ctx: CanvasRenderingContext2D, w: number, h: number, relieve: boolean) => {
    ctx.fillStyle = relieve ? gris(60) : '#d9a90f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = relieve ? gris(230) : '#f0bf1c';
    if (tipo === 'guia') {
      for (let i = 0; i < 4; i++) ctx.fillRect(6, i * (h / 4) + h / 16, w - 12, h / 8);
    } else {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          ctx.beginPath();
          ctx.arc((i + 0.5) * (w / 5), (j + 0.5) * (h / 5), w / 16, 0, Math.PI * 2);
          ctx.fill();
        }
    }
    ctx.strokeStyle = relieve ? gris(20) : 'rgba(90,70,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
  };
  return {
    map: textura(lienzo(128, 128, (c, w, h) => dibujar(c, w, h, false))),
    bumpMap: textura(lienzo(128, 128, (c, w, h) => dibujar(c, w, h, true)), false),
  };
}

// ───────────────────────────── Otros ─────────────────────────────
export function texPanelSolar() {
  const color = lienzo(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c9ccd1';
    ctx.fillRect(0, 0, w, h);
    const cx = 6, cy = 12;
    const cw = (w - 8) / cx, ch = (h - 8) / cy;
    for (let i = 0; i < cx; i++)
      for (let j = 0; j < cy; j++) {
        ctx.fillStyle = '#132447';
        ctx.fillRect(4 + i * cw + 1, 4 + j * ch + 1, cw - 2, ch - 2);
        ctx.fillStyle = 'rgba(160,180,220,0.25)';
        ctx.fillRect(4 + i * cw + cw / 2 - 0.5, 4 + j * ch + 1, 1, ch - 2);
      }
  });
  return { map: textura(color) };
}

export function texMadera() {
  const color = lienzo(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8a5a35';
    ctx.fillRect(0, 0, w, h);
    const r = aleatorio(51);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = `rgba(${60 + r() * 50},${35 + r() * 25},${20 + r() * 10},${0.25 + r() * 0.3})`;
      ctx.fillRect(0, y + Math.sin(y * 0.15) * 2, w, 1 + r() * 2);
    }
  });
  return { map: textura(color) };
}

export function texFollaje(base: string, semilla: number) {
  const color = lienzo(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const c = new THREE.Color(base);
    granos(ctx, w, h, 5000, semilla, (r) => {
      const k = 0.55 + r() * 0.9;
      return `rgba(${Math.min(255, c.r * 255 * k)},${Math.min(255, c.g * 255 * k)},${Math.min(255, c.b * 255 * k)},0.85)`;
    }, 6);
  });
  return { map: textura(color) };
}

/** Textura con texto pintado sobre el asfalto (ej. "SOLO BUS"). */
export function texTextoVial(texto: string, color = '#f4f1e8') {
  const c = lienzo(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = 'bold 150px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(0.62, 1.25);
    ctx.fillText(texto, 0, 0);
    ctx.restore();
  });
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
