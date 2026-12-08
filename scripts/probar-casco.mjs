/**
 * Prueba sin casco de la realidad mixta (passthrough) del Meta Quest 3, con el emulador IWER.
 *
 *   npm run dev                      (en otra terminal)
 *   node scripts/probar-casco.mjs    → capturas/casco/{ar,calle}/NNNN.png
 *
 * Graba dos pasadas con el mismo recorrido de la cabeza:
 *  - ar:    la sesión `immersive-ar` real de la app (solo lo virtual, fondo transparente);
 *  - calle: la sesión VR en «Estado Actual», que hace de cámara del casco (passthrough simulado).
 * Superponiendo ar sobre calle (ffmpeg overlay) se ve lo que vería quien usa el casco parado en la parada.
 *
 * Variables: PASADAS (ar,calle), URL (por defecto http://localhost:5173/), FPS (12), SALIDA (capturas/casco), CHROME (ejecutable).
 */
import { mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright';

const URL_BASE = process.env.URL ?? 'http://localhost:5173/';
const FPS = Number(process.env.FPS ?? 12);
const SALIDA = process.env.SALIDA ?? 'capturas/casco';

// Recorrido de la cabeza, relativo al punto de partida en la parada (m y grados):
// [segundo, x, altura, z, giro (+ izquierda), cabeceo (+ arriba)]. -z = hacia el Ascensor Urbano.
const CLAVES = [
  [0, 0, 1.6, 0, 0, -32],    // mira el menú flotante
  [2.5, 0, 1.6, 0, 0, -32],
  [4.5, 0, 1.6, 0, 0, -3],   // levanta la vista hacia la parada
  [7, 0, 1.6, 0, 35, -3],    // mira hacia la avenida
  [9.5, 0, 1.6, 0, -25, -3],
  [11, 0, 1.6, 0, 0, -3],
  [16, 0.3, 1.6, -6, 0, -4], // camina hacia el refugio
  [19, 1.2, 1.6, -6.5, 70, 0], // gira hacia la calle y el tótem
  [21, 1.2, 1.6, -6.5, 70, 0],
  [23.5, -0.4, 1.6, -8.5, 0, 8], // entra bajo el techo y mira las pantallas
  [26, -0.6, 1.6, -9.5, 15, 14],
  [28, -0.6, 1.6, -9.5, 15, 14],
];

const suave = (t) => t * t * (3 - 2 * t);
function pose(t) {
  let i = 0;
  while (i < CLAVES.length - 2 && CLAVES[i + 1][0] <= t) i++;
  const a = CLAVES[i], b = CLAVES[i + 1];
  const k = suave(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))));
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
}

async function pasada(nombre, modo) {
  const dir = `${SALIDA}/${nombre}`;
  // Carpeta limpia: si quedaran cuadros de una grabación más larga, ffmpeg los sumaría al video.
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const nav = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await nav.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(`${URL_BASE}?view=3d&emular=quest3`);
  await p.waitForFunction(() => window.__pruebaXR, null, { timeout: 90_000 });
  await p.waitForTimeout(6000);
  // Solo el lienzo WebGL, con fondo transparente (lo que no dibuja la app es la «cámara» del casco).
  await p.addStyleTag({ content: 'html,body,#root,.app{background:transparent!important} body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}' });
  await p.evaluate(async (modo) => {
    const X = window.__pruebaXR;
    // En la pasada «calle» solo va el entorno (Modo Render: sin marcadores ni menú flotante).
    X.useEscena.setState({ vehiculos: false, ...(modo === 'vr' ? { estado: 'actual', modoRender: true } : {}) });
    await (modo === 'ar' ? X.xrStore.enterAR() : X.xrStore.enterVR());
  }, modo);
  await p.waitForTimeout(8000);
  const total = Math.round(CLAVES.at(-1)[0] * FPS);
  for (let f = 0; f <= total; f++) {
    const [x, y, z, giro, cabeceo] = pose(f / FPS);
    await p.evaluate(async ([x, y, z, giro, cabeceo]) => {
      const c = window.__pruebaXR.casco, r = Math.PI / 360;
      const cy = Math.cos(giro * r), sy = Math.sin(giro * r), cp = Math.cos(cabeceo * r), sp = Math.sin(cabeceo * r);
      c.position.set(x, y, z);
      c.quaternion.set(cy * sp, sy * cp, -sy * sp, cy * cp); // giro (Y) · cabeceo (X)
      for (let i = 0; i < 4; i++) await new Promise((ok) => requestAnimationFrame(ok));
    }, [x, y, z, giro, cabeceo]);
    await p.screenshot({ path: `${dir}/${String(f).padStart(4, '0')}.png`, omitBackground: true });
    if (f % 24 === 0) console.log(`${nombre}: ${f}/${total}`);
  }
  await nav.close();
}

const PASADAS = (process.env.PASADAS ?? 'ar,calle').split(',');
await Promise.all(PASADAS.map((n) => pasada(n, n === 'ar' ? 'ar' : 'vr')));
console.log(`Listo. Video: ffmpeg -framerate ${FPS} -i ${SALIDA}/calle/%04d.png -framerate ${FPS} -i ${SALIDA}/ar/%04d.png -filter_complex overlay -pix_fmt yuv420p casco.mp4`);
