// Genera el QR de la AR en celular y un cartel imprimible para la parada.
// Uso: npm run qr-ar                      (URL por defecto: demo de GitHub Pages)
//      AR_URL=https://mi-dominio/ar/ npm run qr-ar
import { writeFile } from 'node:fs/promises';
import QRCode from 'qrcode';

const URL_AR = process.env.AR_URL ?? 'https://solsalasdata-arch.github.io/corredor-fascio-xr/ar/';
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
await writeFile('public/ar/qr-ar.svg', qrSvg);

// Cartel A5 vertical (148 × 210 mm) para pegar en el refugio. Texto en Inter / sans del sistema.
const W = 148, H = 210, Q = 82, qx = (W - Q) / 2, qy = 68; // margen blanco ≥ 3 módulos dentro del marco
const cartel = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="Inter, 'Helvetica Neue', Arial, sans-serif">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <rect width="${W}" height="52" fill="${TINTA}"/>
  <text x="12" y="15" font-size="4.2" font-weight="700" letter-spacing=".6" fill="#9fc6e8">PROPUESTA ADRIANO MORONE</text>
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
await writeFile('public/ar/cartel-parada.svg', cartel);
console.log(`✓ QR (${n}×${n} módulos) → ${URL_AR}`);
console.log('  public/ar/qr-ar.svg · public/ar/cartel-parada.svg (A5 para imprimir)');
