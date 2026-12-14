// Genera public/ar/maqueta-propuesta.glb y public/ar/maqueta-actual.glb a partir de la escena 3D.
// Uso: npm run exportar-ar   (levanta Vite en modo dev y usa Playwright/Chromium sin interfaz)
import { mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, prune, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import manifiesto from '../src/ar/manifiesto.json' with { type: 'json' };

// Compresión Draco: el modelo baja de ~15 MB a unos pocos MB (model-viewer trae el decodificador en public/ar/vendor/draco).
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
/**
 * Recomprime las texturas (el GLTFExporter del navegador guarda PNG sin pérdida y pesan la mitad del archivo):
 * PNG opacos y JPEG → JPEG calidad 78; PNG con transparencia (follaje calado) → PNG con paleta.
 */
async function recomprimirTexturas(doc) {
  for (const t of doc.getRoot().listTextures()) {
    const img = Buffer.from(t.getImage());
    const { isOpaque } = await sharp(img).stats();
    if (t.getMimeType() === 'image/png' && !isOpaque) {
      t.setImage(new Uint8Array(await sharp(img).png({ palette: true, quality: 85, compressionLevel: 9 }).toBuffer()));
    } else {
      t.setImage(new Uint8Array(await sharp(img).jpeg({ quality: 78, mozjpeg: true }).toBuffer())).setMimeType('image/jpeg');
    }
  }
}

async function optimizar(bytes) {
  const doc = await io.readBinary(new Uint8Array(bytes));
  await recomprimirTexturas(doc);
  await doc.transform(dedup(), weld(), prune(), draco({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
  const glb = await io.writeBinary(doc);
  const verificado = await io.readBinary(glb);
  const escena = verificado.getRoot().getDefaultScene();
  if (!escena || !verificado.getRoot().listMeshes().length) throw new Error('La maqueta AR no contiene mallas');
  const { min, max } = getBounds(escena);
  for (const [eje, i] of [['x', 0], ['z', 2]]) {
    const [inicio, fin] = manifiesto.recorte[eje];
    const semiancho = (fin - inicio) / (2 * manifiesto.escala);
    if (Math.abs(min[i] + semiancho) > 0.003 || Math.abs(max[i] - semiancho) > 0.003) {
      throw new Error(`La maqueta AR no coincide con el recorte o la escala en ${eje}`);
    }
  }
  return glb;
}

const root = resolve(import.meta.dirname, '..');
const destino = resolve(root, 'public/ar');
const host = '127.0.0.1';
const port = 5199;
const server = await createServer({ root, server: { host, port, strictPort: true }, logLevel: 'warn' });
const soloVerificar = process.argv.includes('--verificar');
let browser, temporal;
try {
  await server.listen();
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const modelos = new Map();
  for (const estado of ['propuesta', 'actual']) {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    page.on('pageerror', (e) => console.error('[página]', e.message));
    await page.goto(`http://${host}:${port}/?view=exportar-ar&estado=${estado}`);
    await page.waitForFunction(() => window.__maquetaAR?.listo, null, { timeout: 180_000 });
    const r = await page.evaluate(() => window.__maquetaAR);
    if (r.error) throw new Error(r.error);
    const glb = await optimizar(Buffer.from(r.base64, 'base64'));
    modelos.set(`maqueta-${estado}.glb`, glb);
    console.log('✓', r.resumen, `→ Draco ${(glb.byteLength / 1e6).toFixed(2)} MB`);
    await page.close();
  }
  if (!soloVerificar) {
    temporal = await mkdtemp(resolve(destino, '.exportar-'));
    await Promise.all([...modelos].map(([nombre, glb]) => writeFile(resolve(temporal, nombre), glb)));
    for (const nombre of modelos.keys()) await rename(resolve(temporal, nombre), resolve(destino, nombre));
  }
} finally {
  try { await browser?.close(); } finally {
    await server.close();
    if (temporal) await rm(temporal, { force: true, recursive: true });
  }
}
