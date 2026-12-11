// Genera el QR de la AR en celular y un cartel imprimible para la parada.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import QRCode from 'qrcode';
import { archivosQR, urlEdicion } from './publicacion.mjs';

/** @param {string} URL_AR @param {string} carpeta @param {'campana' | 'comercial'} edicion */
export async function generarQR(URL_AR, carpeta, edicion) {
const TINTA = '#0B2545', CELESTE = '#008FD5', ROJO = '#D62828';

// Nivel de corrección "Q" (25 %): aguanta suciedad, rayones o un sticker gastado en la parada.
const qr = QRCode.create(URL_AR, { errorCorrectionLevel: 'Q' });
const n = qr.modules.size;
const camino = (x0, y0, tam) => {
  const m = tam / n;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(y, x)) /* BitMatrix.get(fila, columna) */ d += `M${(x0 + x * m).toFixed(3)} ${(y0 + y * m).toFixed(3)}h${m.toFixed(3)}v${m.toFixed(3)}h-${m.toFixed(3)}z`;
  return d;
};

const borde = 4; // zona silenciosa de 4 módulos
const qrSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + borde * 2} ${n + borde * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="${TINTA}" d="${camino(borde, borde, n)}"/></svg>\n`;

// Cartel A5 vertical (148 × 210 mm) para pegar en el refugio. Texto en Inter / sans del sistema.
const W = 148, H = 210, Q = 82, qx = (W - Q) / 2, qy = 68; // margen blanco ≥ 3 módulos dentro del marco
const cartel = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="Inter, 'Helvetica Neue', Arial, sans-serif">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <rect width="${W}" height="52" fill="${TINTA}"/>
  <text x="12" y="15" font-size="4.2" font-weight="700" letter-spacing=".6" fill="#9fc6e8">PROPUESTA DE SOL BRENDA SALAS</text>
  <text x="12" y="29" font-size="11" font-weight="800" fill="#fff">Mirá la nueva parada</text>
  <text x="12" y="42" font-size="11" font-weight="800" fill="${CELESTE}">en tu celular</text>
  <rect x="${qx - 8}" y="${qy - 8}" width="${Q + 16}" height="${Q + 16}" rx="4" fill="#fff" stroke="${CELESTE}" stroke-width="1.2"/>
  <path fill="${TINTA}" d="${camino(qx, qy, Q)}" shape-rendering="crispEdges"/>
  <g font-size="5.2" fill="${TINTA}">
    <text x="14" y="176"><tspan font-weight="800" fill="${ROJO}">1</tspan>  Escaneá el código con la cámara</text>
    <text x="14" y="185"><tspan font-weight="800" fill="${ROJO}">2</tspan>  Tocá «Ver en mi mesa»</text>
    <text x="14" y="194"><tspan font-weight="800" fill="${ROJO}">3</tspan>  Apuntá al piso o a un banco</text>
  </g>
  <text x="${W / 2}" y="205" font-size="3.2" fill="#52637a" text-anchor="middle">Av. Fascio · Senador Pérez – Balcarce · Nodo Ascensor Urbano 2 · Sin descargar apps</text>
</svg>\n`;
const { qr: archivoQR, cartel: archivoCartel } = archivosQR(edicion);
await Promise.all([
  writeFile(resolve(carpeta, archivoQR), qrSvg),
  writeFile(resolve(carpeta, archivoCartel), cartel),
]);
console.log(`✓ QR (${n}×${n} módulos) → ${URL_AR}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const edicion = process.argv.includes('--campana') ? 'campana' : 'comercial';
  const base = urlEdicion(edicion);
  const url = process.env.AR_URL || (base && new URL('ar/', base).href);
  if (!url) throw new Error('Configurá CAMPANA_URL o AR_URL para generar el QR de campaña.');
  await generarQR(url, 'public/ar', edicion);
}
