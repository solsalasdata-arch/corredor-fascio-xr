import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { preview } from 'vite';

const servidores = [];
let browser;
let base;

before(async () => {
  base = {};
  for (const [edicion, mode] of [['comercial', undefined], ['campana', 'campana']]) {
    const servidor = await preview({ mode, preview: { port: 0 } });
    servidores.push(servidor);
    base[edicion] = 'http://127.0.0.1:' + servidor.httpServer.address().port;
  }
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
});

after(async () => {
  try { await browser?.close(); } finally { await Promise.all(servidores.map((servidor) => servidor.close())); }
});

async function abrir(edicion, opciones = {}) {
  const pagina = await browser.newPage(opciones);
  await pagina.route('https://fonts.googleapis.com/**', (ruta) => ruta.fulfill({ contentType: 'text/css', body: '' }));
  await pagina.route('https://dolarapi.com/**', (ruta) => ruta.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { venta: 1500 } }));
  await pagina.goto(base[edicion], { waitUntil: 'domcontentloaded' });
  return pagina;
}

const botonVisor = (pagina, edicion) => pagina.getByRole('button', {
  name: edicion === 'campana' ? 'Ver en 3D' : /Explorar gemelo 3D/i,
  exact: edicion === 'campana',
}).first();

function contrasteTexto(el, selectorFondo) {
  const color = (valor) => valor.match(/[\d.]+/g).map(Number);
  const mezclar = (frente, fondo, alfa) => fondo.map((canal, i) => alfa * frente[i] + (1 - alfa) * canal);
  const luminancia = (rgb) => rgb.reduce((luz, canal, i) => {
    const s = canal / 255;
    return luz + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
  const fondoCSS = color(getComputedStyle(el.closest(selectorFondo)).backgroundColor);
  const fondo = mezclar(fondoCSS, [255, 255, 255], fondoCSS[3] ?? 1);
  const estilo = getComputedStyle(el);
  const luces = [luminancia(mezclar(color(estilo.color), fondo, Number(estilo.opacity))), luminancia(fondo)];
  return (Math.max(...luces) + 0.05) / (Math.min(...luces) + 0.05);
}

test('la marca comercial sigue identificada aunque solo se vea el icono', { timeout: 30000 }, async () => {
  const pagina = await abrir('comercial', { viewport: { width: 375, height: 812 } });
  try {
    assert.equal(await pagina.getByRole('link', { name: /Corredor Av\. Fascio/i }).count(), 1);
    await pagina.setViewportSize({ width: 768, height: 900 });
    assert.equal(await pagina.getByRole('link', { name: /Corredor Av\. Fascio · XR/i }).count(), 1);
  } finally { await pagina.close(); }
});

test('los enlaces de campaña se leen sobre la parte clara del render', { timeout: 30000 }, async () => {
  const pagina = await abrir('campana', { viewport: { width: 375, height: 812 } });
  try {
    const enlace = pagina.getByRole('link', { name: 'Propuesta', exact: true }).first();
    await enlace.waitFor();
    const contraste = await enlace.evaluate(contrasteTexto, 'nav');
    assert.ok(contraste >= 4.5, `contraste: ${contraste.toFixed(2)}:1`);
  } finally { await pagina.close(); }
});

test('el estado seleccionado del visor conserva contraste de lectura', { timeout: 30000 }, async () => {
  const pagina = await abrir('campana', { viewport: { width: 375, height: 812 } });
  try {
    await botonVisor(pagina, 'campana').press('Enter');
    const contraste = await pagina.getByRole('tab', { selected: true }).evaluate(contrasteTexto, 'button');
    assert.ok(contraste >= 4.5, `contraste: ${contraste.toFixed(2)}:1`);
  } finally { await pagina.close(); }
});

for (const edicion of ['campana', 'comercial']) {
  test(`${edicion}: en móvil el HUD cabe entero y permite abrir el simulador`, { timeout: 60000 }, async () => {
    const pagina = await abrir(edicion, { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    try {
      await botonVisor(pagina, edicion).tap();
      const simular = pagina.getByRole('button', { name: 'Simular Visor VR' });
      await simular.waitFor();
      const cabeTitulo = await pagina.locator('.titulo').evaluate((titulo) => titulo.getBoundingClientRect().right <= innerWidth);
      assert.ok(cabeTitulo, 'el título cabe en la barra superior');
      const controles = await pagina.locator('.acciones button').evaluateAll((botones) => botones.map((boton) => {
        const { left, right, height } = boton.getBoundingClientRect();
        return { texto: boton.textContent, cabe: left >= 0 && right <= innerWidth && height >= 40 };
      }));
      assert.deepEqual(controles.filter(({ cabe }) => !cabe), []);
      await simular.tap();
      await pagina.getByRole('button', { name: 'Salir de Simulación VR' }).waitFor();
    } finally { await pagina.close(); }
  });
}

test('abrir el visor normal después del Stand no vuelve a iniciar el recorrido', { timeout: 60000 }, async () => {
  const pagina = await abrir('campana', { viewport: { width: 640, height: 480 } });
  try {
    await pagina.getByRole('button', { name: 'Recorrido automático', exact: true }).press('Enter');
    const mas = pagina.getByRole('button', { name: 'Más opciones' });
    await mas.press('Enter');
    await pagina.getByRole('button', { name: 'Modo Stand', pressed: true }).waitFor();
    await pagina.getByRole('button', { name: '← Propuesta', exact: true }).press('Enter');
    await botonVisor(pagina, 'campana').press('Enter');
    await mas.press('Enter');
    assert.equal(await pagina.getByRole('button', { name: 'Maqueta', pressed: true }).count(), 1);
  } finally { await pagina.close(); }
});

test('los paneles del visor respetan la preferencia de movimiento reducido', { timeout: 60000 }, async () => {
  const pagina = await abrir('campana', { reducedMotion: 'reduce', viewport: { width: 640, height: 480 } });
  try {
    await botonVisor(pagina, 'campana').press('Enter');
    await pagina.getByRole('button', { name: 'Más opciones' }).press('Enter');
    const panel = pagina.locator('.mas');
    assert.equal(await panel.evaluate((el) => getComputedStyle(el).animationName), 'none');
  } finally { await pagina.close(); }
});
