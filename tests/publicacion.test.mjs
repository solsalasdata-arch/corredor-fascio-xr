import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { generarQR } from '../scripts/generar-qr.mjs';
import { urlEdicion } from '../scripts/publicacion.mjs';

test('campaña no hereda la URL comercial', () => {
  assert.equal(urlEdicion('campana', {}), null);
  assert.equal(urlEdicion('comercial', {}).href, 'https://solsalasdata-arch.github.io/corredor-fascio-xr/');
});

test('cada edición resuelve AR bajo su propia subruta', () => {
  const env = {
    CAMPANA_URL: 'https://ejemplo.test/publica/fascio',
    COMERCIAL_URL: 'https://ejemplo.test/comercial/fascio/',
  };
  assert.equal(new URL('ar/', urlEdicion('campana', env)).href, 'https://ejemplo.test/publica/fascio/ar/');
  assert.equal(new URL('ar/', urlEdicion('comercial', env)).href, 'https://ejemplo.test/comercial/fascio/ar/');
});

test('rechaza URLs incompatibles con la publicación de AR', () => {
  for (const CAMPANA_URL of ['http://ejemplo.test/', 'https://a:b@ejemplo.test/', 'https://ejemplo.test/?x=1']) {
    assert.throws(() => urlEdicion('campana', { CAMPANA_URL }), /HTTPS/);
  }
});

test('generar el QR de campaña no sobrescribe los archivos comerciales', async () => {
  const carpeta = await mkdtemp(join(tmpdir(), 'fascio-qr-'));
  try {
    await generarQR('https://comercial.example/ar/', carpeta, 'comercial');
    const comercial = await readFile(join(carpeta, 'qr-ar-comercial.svg'), 'utf8');
    await generarQR('https://campana.example/ar/', carpeta, 'campana');
    assert.deepEqual((await readdir(carpeta)).sort(), [
      'cartel-parada-campana.svg', 'cartel-parada-comercial.svg', 'qr-ar-campana.svg', 'qr-ar-comercial.svg',
    ]);
    assert.equal(await readFile(join(carpeta, 'qr-ar-comercial.svg'), 'utf8'), comercial);
    assert.notEqual(await readFile(join(carpeta, 'qr-ar-campana.svg'), 'utf8'), comercial);
  } finally { await rm(carpeta, { recursive: true, force: true }); }
});
