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

// Recorrido de la cabeza en coordenadas del modelo (m y grados), a partir del punto de alineación de la AR
// (centro del refugio existente, mirando por la vereda hacia el Ascensor; ver src/three/xr/ajusteAR.ts):
// [segundo, x, altura de ojos, z, rumbo, cabeceo (+ arriba)]. Rumbo como en three: 90 = hacia -x (Lamadrid), 180 = hacia +z (la calle).
const PUNTO = { x: 1, z: -10.35, giro: 90 };
const CLAVES_MUNDO = [
  [0, 1, 1.6, -10.35, 90, -32],     // bajo el refugio: mira el menú flotante
  [2.5, 1, 1.6, -10.35, 90, -32],
  [4.5, 1, 1.6, -10.35, 90, 2],     // levanta la vista: vereda hacia el Ascensor
  [7.5, 1, 1.6, -10.35, 160, 0],    // gira hacia la calle y la dársena
  [12, 6.5, 1.6, -8.4, 150, -2],    // sale a la vereda, hacia el tótem
  [15, 6.5, 1.6, -8.4, 75, 0],      // se da vuelta y mira la parada nueva
  [20, 11, 1.6, -9.6, 92, 0],       // se aleja por la vereda: parada y tótem juntos
  [22, 11, 1.6, -9.6, 92, 0],
  [26, 1.5, 1.6, -10.1, 112, 8],    // vuelve bajo el techo y mira las pantallas
  [28, 1.5, 1.6, -10.1, 112, 10],
];
// A coordenadas del casco (relativas al punto de alineación, con -z hacia adelante).
const CLAVES = CLAVES_MUNDO.map(([t, x, y, z, rumbo, cab]) => {
  const g = (PUNTO.giro * Math.PI) / 180, dx = x - PUNTO.x, dz = z - PUNTO.z;
  return [t, dx * Math.cos(g) - dz * Math.sin(g), y, dx * Math.sin(g) + dz * Math.cos(g), rumbo - PUNTO.giro, cab];
});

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
  // Las dos pasadas parten del mismo punto: la cabeza en el origen, alineada con el refugio real.
  await p.evaluate(async () => {
    const c = window.__pruebaXR.casco;
    c.position.set(0, 1.6, 0); c.quaternion.set(0, 0, 0, 1);
    for (let i = 0; i < 4; i++) await new Promise((ok) => requestAnimationFrame(ok));
    (await import('/src/three/xr/ajusteAR.ts')).alinearAqui();
  });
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
