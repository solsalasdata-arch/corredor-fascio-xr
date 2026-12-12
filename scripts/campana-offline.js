const { version, recursos } = CONFIGURACION_CAMPANA;
const raiz = self.registration.scope;
const prefijo = `fascio-campana:${raiz}:`;
const cache = prefijo + version;
const entrada = new URL('index.html', raiz).href;
const archivos = new Set(recursos.map((ruta) => new URL(ruta, raiz).href));

self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    try {
      await (await caches.open(cache)).addAll([...archivos].map((url) => new Request(url, { cache: 'reload' })));
    } catch (error) {
      await caches.delete(cache);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const anteriores = (await caches.keys()).filter((nombre) => nombre.startsWith(prefijo) && nombre !== cache);
    await Promise.all(anteriores.map((nombre) => caches.delete(nombre)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    url.search = '';
    if (url.href !== raiz && url.href !== entrada) return;
    evento.respondWith(fetch(request).catch(async () => (await (await caches.open(cache)).match(entrada)) ?? Response.error()));
  } else if (archivos.has(url.href)) {
    evento.respondWith((async () => (await (await caches.open(cache)).match(url.href)) ?? fetch(request))());
  }
});
