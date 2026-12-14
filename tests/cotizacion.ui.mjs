import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { sinIntro } from './sin-intro.mjs';

let servidor, browser, base;
const api = 'https://dolarapi.com/v1/dolares/';
before(async () => {
  servidor = await preview({ preview: { port: 0 } });
  base = 'http://127.0.0.1:' + servidor.httpServer.address().port;
  browser = sinIntro(await chromium.launch());
});
after(async () => {
  try { await browser?.close(); } finally { await servidor?.close(); }
});

async function abrirPaginaSinAbortSignalModerno() {
  const pagina = await browser.newPage();
  await pagina.addInitScript(() => {
    delete AbortSignal.any;
    delete AbortSignal.timeout;
  });
  return pagina;
}

test('una cotización disponible se muestra sin esperar la otra ni reemplazar la elección manual', { timeout: 20000 }, async () => {
  const pagina = await abrirPaginaSinAbortSignalModerno();
  const blue = Promise.withResolvers();
  try {
    const responder = (ruta, venta) => ruta.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { venta, fechaActualizacion: new Date().toISOString() },
    });
    await pagina.route(api + 'oficial', (ruta) => responder(ruta, 1250));
    await pagina.route(api + 'blue', async (ruta) => {
      if (await blue.promise) await responder(ruta, 1400);
    });
    await pagina.goto(base);
    const cotizacion = pagina.locator('.lp-cotiz').first();
    await cotizacion.getByText(/1 USD = .*1\.250 ARS/).waitFor();
    await cotizacion.getByRole('button', { name: 'Editar manual' }).click();
    const manual = cotizacion.getByRole('spinbutton');
    await manual.fill('1700');
    const respuesta = pagina.waitForResponse(api + 'blue');
    blue.resolve(true);
    await respuesta;
    assert.equal(await manual.inputValue(), '1700');
    await cotizacion.getByRole('button', { name: 'Dólar Blue' }).click();
    await cotizacion.getByText(/1 USD = .*1\.400 ARS/).waitFor();
    await cotizacion.getByRole('button', { name: 'Editar manual' }).click();
    assert.equal(await manual.inputValue(), '1700');
  } finally {
    blue.resolve(false);
    await pagina.close();
  }
});

test('cotización sin respuesta termina en respaldo y no se anuncia como vigente', { timeout: 20000 }, async () => {
  const pagina = await abrirPaginaSinAbortSignalModerno();
  try {
    await pagina.route(api + 'oficial', (ruta) => ruta.abort());
    await pagina.route(api + 'blue', () => {});
    await pagina.goto(base);
    const cotizacion = pagina.locator('.lp-cotiz').first();
    await cotizacion.getByText('Consultando dolarapi.com', { exact: false }).waitFor();
    await cotizacion.getByText('Cotización de respaldo:', { exact: true }).waitFor();
    await cotizacion.getByText(/1 USD = .*1\.500 ARS/).waitFor();
    assert.equal(await cotizacion.getByText('Cotización en vivo:', { exact: true }).count(), 0);
  } finally { await pagina.close(); }
});
