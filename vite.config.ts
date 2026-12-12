import react from '@vitejs/plugin-react';
import { access, copyFile, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
import { generarQR } from './scripts/generar-qr.mjs';
import { archivosQR, urlEdicion } from './scripts/publicacion.mjs';

const manifiestoAR = resolve(import.meta.dirname, 'src/ar/manifiesto.json');

/**
 * El store de @react-three/xr importa de forma diferida su emulador de visor (iwer + salas sintéticas, ~6 MB).
 * Usamos `emulate: false`, así que en producción nunca se ejecuta: lo reemplazamos por un módulo vacío
 * para que no se publique en el build. En `npm run dev` sigue disponible tal cual.
 */
function sinEmuladorXR(): Plugin {
  // Sin prefijo \0: Vite lo convertiría en «_», y GitHub Pages (Jekyll) no publica archivos que empiezan con «_».
  const ID = 'virtual-sin-emulador-xr';
  return {
    name: 'sin-emulador-xr',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './emulate.js' && importer && /[\\/]@pmndrs[\\/]xr[\\/]/.test(importer)) return ID;
      return null;
    },
    load(id) {
      if (id === ID) return 'export function emulate() { return undefined; }';
      return null;
    },
  };
}

/**
 * Dos ediciones del mismo sitio, compiladas por separado:
 *  - comercial (por defecto): `npm run build`          → dist/          (landing con visores, calculadora y honorarios)
 *  - campaña (pública):       `npm run build:campana`  → dist-campana/  (landing sin precios ni cotización)
 * La edición de campaña usa `src/main-campana.tsx` como entrada, así que su bundle no incluye la landing comercial.
 */
function edicionCampana(): Plugin {
  return {
    name: 'edicion-campana',
    configureServer({ config, middlewares }) {
      const carpetaAR = resolve(config.publicDir, 'ar');
      middlewares.use(async (req, res, next) => {
        const ruta = req.url?.split('?')[0];
        if ((req.method !== 'GET' && req.method !== 'HEAD') || (ruta !== '/ar/' && ruta !== '/ar/index.html')) return next();
        try {
          const qr = archivosQR('campana').qr;
          const [html, tieneQR] = await Promise.all([
            readFile(resolve(carpetaAR, 'index.html'), 'utf8'),
            access(resolve(carpetaAR, qr)).then(() => true, () => false),
          ]);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(htmlARCampana(html, tieneQR));
        } catch (error) { next(error); }
      });
    },
    // `pre`: el cambio de entrada tiene que ocurrir antes de que Vite resuelva el <script> del HTML.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace('/src/main.tsx', '/src/main-campana.tsx')
        .replace(
          /<meta name="description" content="[^"]*" \/>/,
          '<meta name="description" content="Una nueva Avenida Fascio: Nodo de Transporte Educativo junto al Ascensor Urbano 2, San Salvador de Jujuy. Propuesta de Sol Brenda Salas." />',
        )
        .replace(/<title>[^<]*<\/title>/, '<title>Una nueva Av. Fascio · Sol Brenda Salas</title>'),
    },
  };
}

function htmlARCampana(html: string, tieneQR: boolean) {
  return html.replace(` src="./${archivosQR('comercial').qr}"`,
    tieneQR ? ` src="./${archivosQR('campana').qr}"` : '');
}

function metadatosPublicacion(campana: boolean): Plugin {
  const edicion = campana ? 'campana' : 'comercial';
  return {
    name: 'metadatos-publicacion',
    transformIndexHtml(html) {
      const titulo = html.match(/<title>([^<]*)<\/title>/)?.[1];
      const descripcion = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
      if (!titulo || !descripcion) return;
      const url = urlEdicion(edicion);
      const og = (clave: string, content: string) => ({ tag: 'meta', attrs: { property: `og:${clave}`, content } });
      return [
        { tag: 'meta', attrs: { name: 'author', content: 'Sol Brenda Salas' } },
        og('type', 'website'),
        og('locale', 'es_AR'),
        og('title', titulo),
        og('description', descripcion),
        ...(url ? [
          { tag: 'link', attrs: { rel: 'canonical', href: url.href } },
          og('url', url.href),
          og('image', new URL('img/campana/portada.webp', url).href),
          og('image:alt', 'Render del Ascensor Urbano 2 y la parada propuesta sobre Av. Fascio'),
        ] : []),
      ];
    },
  };
}

function respetarPresupuesto(recurso: string, bytes: number, maxKiB: number) {
  const kib = bytes / 1024;
  if (kib > maxKiB) throw new Error(`${recurso}: ${kib.toFixed(1)} KiB supera el presupuesto de ${maxKiB} KiB`);
  console.log(`✓ Presupuesto ${recurso}: ${kib.toFixed(1)} / ${maxKiB} KiB`);
}

function presupuestos(): Plugin {
  return {
    name: 'presupuestos-de-publicacion',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      if (!dir) return;
      const landing = Object.values(bundle).find((chunk) => chunk.type === 'chunk' && chunk.isEntry);
      const visor = Object.values(bundle).find((chunk) => chunk.type === 'chunk' && chunk.facadeModuleId?.endsWith('/src/Visor.tsx'));
      if (!landing || !visor) throw new Error('No se encontraron la landing y el visor para medir el build');
      const medidos = new Set<string>();
      function medirJS(nombre: string): number {
        const chunk = bundle[nombre];
        if (medidos.has(nombre) || chunk?.type !== 'chunk') return 0;
        medidos.add(nombre);
        return gzipSync(chunk.code).byteLength + chunk.imports.reduce((total, dependencia) => total + medirJS(dependencia), 0);
      }
      respetarPresupuesto('JS de la landing (gzip)', medirJS(landing.fileName), 100);
      respetarPresupuesto('JS adicional del visor (gzip)', medirJS(visor.fileName), 600);
      const ar = resolve(dir, 'ar');
      const archivos = ['index.html', 'vendor/model-viewer.min.js', 'vendor/draco/draco_decoder.js', 'vendor/draco/draco_wasm_wrapper.js', 'vendor/draco/draco_decoder.wasm'];
      const [manifiesto, html, visorAR, decoder, wrapper, wasm] = await Promise.all([readFile(manifiestoAR), ...archivos.map((nombre) => readFile(resolve(ar, nombre)))]);
      const comprimido = (archivo: Buffer) => gzipSync(archivo).byteLength;
      respetarPresupuesto('página y motor AR (gzip + WASM)', comprimido(html) + comprimido(manifiesto) + comprimido(visorAR) +
        Math.max(comprimido(decoder), comprimido(wrapper) + wasm.byteLength), 600);
      for (const estado of ['actual', 'propuesta']) {
        respetarPresupuesto(`GLB AR ${estado}`, (await readFile(resolve(ar, `maqueta-${estado}.glb`))).byteLength, 1800);
      }
    },
  };
}

function presentacionSinConexion(): Plugin {
  return {
    name: 'presentacion-sin-conexion',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      if (!dir) return;
      const entrada = Object.values(bundle).find((chunk) => chunk.type === 'chunk' && chunk.isEntry);
      if (!entrada) throw new Error('No se encontró la entrada de la presentación');
      const recursos = new Set(['index.html', 'favicon.svg', ...[
        'aerea', 'ascensor', 'comparar-actual', 'comparar-propuesta', 'parada-dorada', 'parada', 'portada-movil', 'portada',
      ].map((imagen) => `img/campana/${imagen}.webp`)]);
      function agregar(nombre: string) {
        if (recursos.has(nombre)) return;
        recursos.add(nombre);
        const chunk = bundle[nombre];
        if (chunk?.type !== 'chunk') return;
        chunk.imports.forEach(agregar);
        chunk.viteMetadata?.importedCss.forEach(agregar);
        chunk.viteMetadata?.importedAssets.forEach(agregar);
      }
      agregar(entrada.fileName);
      const codigo = await readFile(resolve(import.meta.dirname, 'scripts/campana-offline.js'), 'utf8');
      const hash = createHash('sha256').update(codigo);
      for (const archivo of recursos) hash.update(archivo).update(await readFile(resolve(dir, archivo)));
      const config = JSON.stringify({ version: hash.digest('hex').slice(0, 16), recursos: [...recursos] });
      await writeFile(resolve(dir, 'campana-offline.js'), codigo.replace('CONFIGURACION_CAMPANA', config));
    },
  };
}

function recursosPublicados(campana: boolean): Plugin {
  return {
    name: 'recursos-publicados',
    configureServer({ middlewares }) {
      middlewares.use(async (req, res, next) => {
        if ((req.method !== 'GET' && req.method !== 'HEAD') || req.url?.split('?')[0] !== '/ar/manifiesto.json') return next();
        try {
          const manifiesto = await readFile(manifiestoAR);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(manifiesto);
        } catch (error) { next(error); }
      });
    },
    async writeBundle({ dir }) {
      if (!dir) return;
      const ar = resolve(dir, 'ar');
      await copyFile(manifiestoAR, resolve(ar, 'manifiesto.json'));
      const edicion = campana ? 'campana' : 'comercial';
      const url = urlEdicion(edicion);
      if (campana) await rm(resolve(dir, 'headsets'), { recursive: true, force: true });
      const otrasEdiciones = url ? [campana ? 'comercial' : 'campana'] as const : ['comercial', 'campana'] as const;
      await Promise.all(otrasEdiciones.flatMap((otra) => Object.values(archivosQR(otra)))
        .map((archivo) => rm(resolve(ar, archivo), { force: true })));
      if (url) await generarQR(new URL('ar/', url).href, ar, edicion);
      if (campana) {
        const entrada = resolve(ar, 'index.html');
        const html = await readFile(entrada, 'utf8');
        await writeFile(entrada, htmlARCampana(html, url !== null));
      }
    },
  };
}

// base './' permite servir el build desde cualquier carpeta o subruta (zip, hosting estático).
export default defineConfig(({ mode }) => {
  const campana = mode === 'campana';
  return {
    base: './',
    plugins: [sinEmuladorXR(), react(), recursosPublicados(campana), presupuestos(), ...(campana ? [edicionCampana(), presentacionSinConexion()] : []), metadatosPublicacion(campana)],
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
    build: { chunkSizeWarningLimit: 2500, outDir: campana ? 'dist-campana' : 'dist' },
  };
});
