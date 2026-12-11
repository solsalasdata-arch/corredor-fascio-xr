import assert from 'node:assert/strict';
import { test } from 'node:test';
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
