import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

let servidor, browser, base;
before(async () => {
  servidor = await preview({ mode: 'campana', preview: { port: 0 } });
  assert.equal(servidor.httpServer.address().address, '127.0.0.1');
  base = 'http://127.0.0.1:' + servidor.httpServer.address().port;
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
});
after(async () => {
  try { await browser?.close(); } finally { await servidor?.close(); }
});

test('la comparación pública no necesita WebGL ni cargar el visor', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage();
  try {
    await pagina.route('**/assets/Visor-*.js', (ruta) => ruta.abort());
    await pagina.goto(base + '/?view=comparar');
    await pagina.getByRole('heading', { name: 'Antes y después' }).waitFor();
    const imagenes = pagina.locator('.comparacion-estatica img');
    assert.equal(await imagenes.count(), 2);
    for (const imagen of await imagenes.all()) {
      await imagen.scrollIntoViewIfNeeded();
      await pagina.waitForFunction((src) => [...document.images].some((i) => i.src === src && i.naturalWidth > 0),
        await imagen.evaluate((i) => i.src));
    }
    const deslizador = pagina.getByRole('slider', { name: 'Mostrar propuesta' });
    await deslizador.press('Home');
    assert.equal(await imagenes.nth(1).evaluate((imagen) => getComputedStyle(imagen).clipPath), 'inset(0px 0px 0px 100%)');
    await deslizador.press('End');
    assert.equal(await deslizador.getAttribute('aria-valuetext'), '0% hoy, 100% propuesta');
    assert.equal(await imagenes.nth(1).evaluate((imagen) => getComputedStyle(imagen).clipPath), 'inset(0px 0px 0px 0%)');
    assert.equal(await pagina.locator('canvas').count(), 0);
    assert.doesNotMatch(await pagina.locator('meta[name="viewport"]').getAttribute('content'), /user-scalable=no|maximum-scale=1/);
  } finally { await pagina.close(); }
});

test('la campaña guardada abre sin conexión con los renders y la ficha', { timeout: 30000 }, async () => {
  const contexto = await browser.newContext({ viewport: { width: 375, height: 812 } });
  try {
    const pagina = await contexto.newPage();
    await pagina.goto(base + '/');
    assert.deepEqual(await pagina.evaluate(() => caches.keys()), []);
    await pagina.getByRole('button', { name: 'Guardar presentación sin conexión' }).press('Enter', { timeout: 5000 });
    await pagina.getByRole('status').filter({ hasText: 'Presentación guardada' }).waitFor({ timeout: 8000 });
    await pagina.waitForFunction(() => navigator.serviceWorker.controller != null, undefined, { timeout: 5000 });
    const guardado = await pagina.evaluate(async () => {
      const nombres = await caches.keys();
      return (await (await caches.open(nombres[0])).keys()).map((req) => new URL(req.url).pathname);
    });
    assert.ok(guardado.includes('/img/campana/portada-movil.webp'));
    assert.ok(!guardado.some((url) => /\/ar\/|\/headsets\/|\/Visor-/.test(url)));

    await contexto.setOffline(true);
    await pagina.reload();
    await pagina.waitForFunction(() => document.querySelector('.ed-hero-img')?.naturalWidth > 0, undefined, { timeout: 5000 });
    await pagina.getByRole('link', { name: 'Abrir ficha para imprimir' }).press('Enter');
    await pagina.getByRole('button', { name: 'Imprimir / guardar PDF' }).waitFor();
    await pagina.waitForFunction(() => {
      const renders = [...document.querySelectorAll('.comparacion-estatica img')];
      return renders.length === 2 && renders.every((img) => img.naturalWidth > 0);
    });
  } finally { await contexto.close(); }
});

test('la ficha imprimible presenta las imágenes completas y la autoría', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage({ viewport: { width: 375, height: 812 } });
  try {
    await pagina.addInitScript(() => {
      window.print = () => { window.solicitoImprimir = true; };
    });
    await pagina.goto(base + '/');
    await pagina.getByRole('link', { name: 'Abrir ficha para imprimir' }).press('Enter', { timeout: 8000 });
    const imprimir = pagina.getByRole('button', { name: 'Imprimir / guardar PDF' });
    await imprimir.press('Enter', { timeout: 5000 });
    assert.equal(await pagina.evaluate(() => window.solicitoImprimir), true);
    await pagina.getByRole('slider', { name: 'Mostrar propuesta' }).press('Home');

    await pagina.emulateMedia({ media: 'print' });
    await imprimir.waitFor({ state: 'hidden' });
    await pagina.getByText('Propuesta de Sol Brenda Salas', { exact: true }).waitFor();
    assert.equal(await pagina.getByRole('slider').count(), 0);
    const imagenes = pagina.locator('.comparacion-estatica img');
    const [hoy, propuesta] = await imagenes.evaluateAll((els) => els.map((img) => ({
      x: img.getBoundingClientRect().x,
      corte: getComputedStyle(img).clipPath,
      cargada: img.naturalWidth > 0,
    })));
    assert.ok(hoy.cargada && propuesta.cargada);
    assert.ok(hoy.x < propuesta.x);
    assert.equal(propuesta.corte, 'none');
  } finally { await pagina.close(); }
});

test('WebGL no disponible: el visor muestra alternativa y permite reintentar', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage();
  try {
    await pagina.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      window.reactivarWebGL = () => { HTMLCanvasElement.prototype.getContext = original; };
      HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
        return tipo.startsWith('webgl') ? null : original.call(this, tipo, ...args);
      };
    });
    await pagina.goto(base + '/?view=3d');
    await pagina.getByRole('alert').filter({ hasText: 'No pudimos abrir el recorrido 3D' }).waitFor();
    await pagina.getByRole('heading', { name: 'Antes y después' }).waitFor();
    await pagina.evaluate(() => window.reactivarWebGL());
    await pagina.getByRole('button', { name: 'Reintentar 3D' }).click();
    await pagina.locator('canvas').waitFor();
    await pagina.getByRole('button', { name: 'Planta CAD' }).waitFor();
  } finally { await pagina.close(); }
});

test('el recorrido muestra datos del diseño, abre una vista 3D y permite compartir otra', { timeout: 60000 }, async () => {
  const pagina = await browser.newPage();
  let urlCompartida;
  try {
    await pagina.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (url) => {
          if (window.denegarCopia) throw new DOMException('Permiso denegado', 'NotAllowedError');
          window.enlaceCopiado = url;
        } },
      });
    });
    await pagina.goto(base);
    const recorrido = pagina.getByRole('region', { name: 'El nodo en tres paradas' });
    const refugio = pagina.getByRole('heading', { name: 'Esperar y subir con lugar' });
    const parada = recorrido.getByRole('listitem').filter({ has: refugio });
    await parada.getByText('Qué cambia en esta parada').press('Enter');
    await parada.getByText(/Dársena exclusiva de 18 m/).waitFor();
    assert.equal(await pagina.locator('canvas').count(), 0);
    await parada.getByRole('link', { name: /Ver en 3D/ }).click();
    await pagina.getByRole('button', { name: /Nodo Educativo/, pressed: true }).waitFor();
    await pagina.waitForFunction(() => document.activeElement instanceof HTMLCanvasElement);
    await pagina.getByRole('button', { name: 'Más opciones' }).press('Enter');
    await pagina.getByRole('button', { name: 'Peatón 1:1' }).waitFor();
    await pagina.getByRole('button', { name: 'Peatón 1:1', pressed: true }).waitFor();
    const enlace = pagina.getByRole('textbox', { name: 'Enlace a la vista seleccionada' });
    assert.equal(await enlace.inputValue(), base + '/?view=3d&vista=refugio');
    const copiar = pagina.getByRole('button', { name: 'Copiar enlace' });
    await copiar.press('Enter');
    const aviso = pagina.locator('.vista-compartir').getByRole('status');
    await aviso.filter({ hasText: 'Enlace copiado.' }).waitFor();
    assert.equal(await pagina.evaluate(() => window.enlaceCopiado), await enlace.inputValue());
    await pagina.getByRole('button', { name: /Vista Aérea/ }).press('Enter');
    await pagina.getByRole('button', { name: 'Maqueta', pressed: true }).waitFor();
    assert.equal(await enlace.inputValue(), base + '/?view=3d&vista=nodo');
    assert.equal(await aviso.textContent(), '');
    await pagina.evaluate(() => { window.denegarCopia = true; });
    await copiar.press('Enter');
    await aviso.filter({ hasText: 'No se pudo copiar automáticamente.' }).waitFor();
    assert.equal(await enlace.evaluate((campo) => campo === document.activeElement
      && campo.selectionStart === 0 && campo.selectionEnd === campo.value.length), true);
    urlCompartida = await enlace.inputValue();
  } finally { await pagina.close(); }

  const receptora = await browser.newPage();
  try {
    await receptora.goto(urlCompartida, { waitUntil: 'domcontentloaded' });
    await receptora.getByRole('button', { name: /Vista Aérea/, pressed: true }).waitFor();
    await receptora.getByRole('button', { name: 'Más opciones' }).press('Enter');
    await receptora.getByRole('button', { name: 'Maqueta', pressed: true }).waitFor();
    await receptora.getByRole('button', { name: /Nodo Educativo/ }).press('Enter');
    await receptora.getByRole('button', { name: 'Peatón 1:1', pressed: true }).waitFor();
    await receptora.waitForFunction(() => document.activeElement instanceof HTMLCanvasElement);
  } finally { await receptora.close(); }
});

test('el teclado abre y cierra el minimapa sin cambiar el estado; XR denegado ofrece reintento', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage();
  try {
    await pagina.addInitScript(() => {
      const xr = new EventTarget();
      xr.isSessionSupported = async () => true;
      xr.requestSession = async () => { throw new DOMException('Permiso denegado', 'NotAllowedError'); };
      Object.defineProperty(navigator, 'xr', { value: xr });
    });
    await pagina.goto(base + '/?view=3d');
    const estado = pagina.locator('[role="tab"][aria-selected="true"]');
    const inicial = await estado.textContent();
    await pagina.getByRole('button', { name: 'Planta CAD' }).press('Space');
    const ampliar = pagina.getByRole('button', { name: 'Ampliar planta del tramo' });
    await ampliar.press('Space');
    const dialogo = pagina.getByRole('dialog', { name: 'Planta ampliada del tramo' });
    await dialogo.waitFor();
    assert.equal(await estado.textContent(), inicial);
    await pagina.keyboard.press('Escape');
    await dialogo.waitFor({ state: 'hidden' });
    assert.equal(await ampliar.evaluate((el) => el === document.activeElement), true);
    await pagina.getByRole('button', { name: 'Más opciones' }).press('Enter');
    await pagina.getByRole('button', { name: 'Peatón 1:1' }).press('Space');
    assert.equal(await pagina.locator('canvas').evaluate((el) => el === document.activeElement), true);
    const vr = pagina.getByRole('button', { name: 'VR', exact: true });
    await vr.press('Enter');
    await pagina.getByRole('alert').filter({ hasText: 'No se pudo iniciar VR' }).waitFor();
    await pagina.getByRole('button', { name: 'Reintentar VR' }).waitFor();
  } finally { await pagina.close(); }
});

test('un fallo al cargar el GLB muestra una alternativa y se puede reintentar', { timeout: 60000 }, async () => {
  const pagina = await browser.newPage();
  try {
    const modelo = '**/maqueta-actual.glb';
    await pagina.route(modelo, (ruta) => ruta.abort());
    await pagina.goto(base + '/ar/?estado=actual');
    await pagina.getByRole('alert').filter({ hasText: 'No pudimos cargar la maqueta' }).waitFor();
    assert.equal(await pagina.getByRole('link', { name: 'Ver antes y después', exact: true }).getAttribute('href'), '../?view=comparar');
    await pagina.getByRole('button', { name: 'Reintentar maqueta' }).click();
    await pagina.waitForFunction(() => document.querySelector('model-viewer').loaded);
    await pagina.getByRole('alert').filter({ hasText: 'No pudimos cargar la maqueta' }).waitFor({ state: 'hidden' });
    const visor = pagina.locator('model-viewer');
    const parada = await visor.evaluate((el) => el.queryHotspot('hotspot-parada')?.position.toString());
    assert.equal(parada, '0.125m 0.021m -0.025m');
    const urlRecuperada = await visor.evaluate((el) => el.src);
    assert.match(urlRecuperada, /maqueta-actual\.glb\?reintento=1$/);
    await pagina.getByRole('button', { name: 'Propuesta', exact: true }).click();
    assert.match(await visor.evaluate((el) => el.src), /maqueta-propuesta\.glb$/);
    await pagina.getByRole('button', { name: 'Hoy', exact: true }).click();
    assert.equal(await visor.evaluate((el) => el.src), urlRecuperada);
  } finally { await pagina.close(); }
});

test('una descarga AR que no responde ofrece reintentar y ver imágenes', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage();
  let liberar;
  const pendiente = new Promise((resolver) => { liberar = resolver; });
  try {
    await pagina.clock.install();
    const modeloInicial = (url) => url.pathname.endsWith('/maqueta-actual.glb') && !url.search;
    await pagina.route(modeloInicial, async (ruta) => {
      await pendiente;
      await ruta.abort().catch(() => {});
    });
    const descarga = pagina.waitForRequest((req) => modeloInicial(new URL(req.url())));
    await pagina.goto(base + '/ar/?estado=actual');
    await descarga;
    await pagina.getByRole('status').filter({ hasText: 'Cargando la maqueta' }).waitFor();

    await pagina.clock.fastForward(31000);
    await pagina.getByRole('alert').filter({ hasText: 'La maqueta está tardando' }).waitFor({ timeout: 5000 });
    await pagina.getByRole('link', { name: 'Ver antes y después', exact: true }).waitFor();
    await pagina.getByRole('button', { name: 'Reintentar maqueta' }).click();
    await pagina.waitForFunction(() => document.querySelector('model-viewer').loaded);
    await pagina.getByRole('alert').filter({ hasText: 'La maqueta está tardando' }).waitFor({ state: 'hidden' });
    assert.match(await pagina.locator('model-viewer').evaluate((el) => el.src), /maqueta-actual\.glb\?reintento=1$/);
  } finally {
    liberar();
    await pagina.close();
  }
});

test('la preparación y la descarga AR comparten los mismos 30 segundos', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage();
  let servirManifiesto;
  let soltarModelo;
  const manifiestoPendiente = new Promise((resolver) => { servirManifiesto = resolver; });
  const modeloPendiente = new Promise((resolver) => { soltarModelo = resolver; });
  try {
    await pagina.clock.install();
    await pagina.route('**/ar/manifiesto.json', async (ruta) => {
      await manifiestoPendiente;
      await ruta.continue().catch(() => {});
    });
    await pagina.route('**/ar/maqueta-actual.glb', async (ruta) => {
      await modeloPendiente;
      await ruta.abort().catch(() => {});
    });
    const manifiesto = pagina.waitForRequest('**/ar/manifiesto.json');
    await pagina.goto(base + '/ar/?estado=actual', { waitUntil: 'commit' });
    await manifiesto;
    const carga = pagina.getByRole('status').filter({ hasText: 'Cargando la maqueta' });
    await carga.waitFor();
    await pagina.clock.fastForward(20000);
    const descarga = pagina.waitForRequest('**/ar/maqueta-actual.glb');
    servirManifiesto();
    await descarga;
    await carga.waitFor();

    await pagina.clock.fastForward(11000);
    await pagina.getByRole('alert').filter({ hasText: 'La maqueta está tardando' }).waitFor({ timeout: 5000 });
    await pagina.getByRole('link', { name: 'Ver antes y después', exact: true }).waitFor();
  } finally {
    servirManifiesto();
    soltarModelo();
    await pagina.close();
  }
});

test('AR sin WebGL muestra la alternativa sin iniciar la descarga del modelo', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage();
  try {
    await pagina.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
        return tipo.startsWith('webgl') ? null : original.call(this, tipo, ...args);
      };
    });
    await pagina.goto(base + '/ar/');
    await pagina.getByRole('alert').filter({ hasText: 'La maqueta necesita WebGL 2' }).waitFor();
    assert.equal(await pagina.locator('model-viewer').evaluate((el) => el.src), undefined);
    assert.equal(await pagina.locator('.hotspot:visible').count(), 0);
    assert.equal(await pagina.getByRole('button', { name: 'Ver en mi mesa', exact: true }).isVisible(), false);
    await pagina.getByRole('button', { name: 'Reintentar maqueta' }).waitFor();
    await pagina.getByRole('link', { name: 'Ver antes y después', exact: true }).waitFor();
  } finally { await pagina.close(); }
});

test('la calidad reducida limita la resolución sin recargar el visor', { timeout: 30000 }, async () => {
  const pagina = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2 });
  try {
    await pagina.goto(base + '/?view=3d');
    await pagina.getByRole('button', { name: 'Más opciones' }).press('Enter');
    const calidad = pagina.getByRole('button', { name: 'Calidad reducida' });
    const dprEsUno = (uno) => {
      const canvas = document.querySelector('canvas');
      return (canvas.width === canvas.clientWidth) === uno;
    };
    await pagina.waitForFunction(dprEsUno, false);
    await calidad.press('Space');
    await pagina.waitForFunction(dprEsUno, true);
    assert.equal(await calidad.getAttribute('aria-pressed'), 'true');
    await calidad.press('Space');
    await pagina.waitForFunction(dprEsUno, false);
  } finally { await pagina.close(); }
});
