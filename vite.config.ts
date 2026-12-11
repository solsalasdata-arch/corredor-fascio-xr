import react from '@vitejs/plugin-react';
import { access, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { generarQR } from './scripts/generar-qr.mjs';
import { archivosQR, urlEdicion } from './scripts/publicacion.mjs';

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

function recursosPublicados(campana: boolean): Plugin {
  return {
    name: 'recursos-publicados',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) return;
      const ar = resolve(dir, 'ar');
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
    plugins: [sinEmuladorXR(), react(), recursosPublicados(campana), ...(campana ? [edicionCampana()] : [])],
    server: { host: true, allowedHosts: true },
    preview: { host: true, allowedHosts: true },
    build: { chunkSizeWarningLimit: 2500, outDir: campana ? 'dist-campana' : 'dist' },
  };
});
