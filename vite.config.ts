import react from '@vitejs/plugin-react';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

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
    // `pre`: el cambio de entrada tiene que ocurrir antes de que Vite resuelva el <script> del HTML.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace('/src/main.tsx', '/src/main-campana.tsx')
        .replace(
          /<meta name="description" content="[^"]*" \/>/,
          '<meta name="description" content="Una nueva Avenida Fascio: Nodo de Transporte Educativo junto al Ascensor Urbano 2, San Salvador de Jujuy. Propuesta Adriano Morone." />',
        )
        .replace(/<title>[^<]*<\/title>/, '<title>Una nueva Av. Fascio · Adriano Morone</title>'),
    },
    // Las fotos de producto de los visores son de la landing comercial: no se publican en la edición de campaña.
    closeBundle() {
      rmSync(resolve(__dirname, 'dist-campana/headsets'), { recursive: true, force: true });
    },
  };
}

// base './' permite servir el build desde cualquier carpeta o subruta (zip, hosting estático).
export default defineConfig(({ mode }) => {
  const campana = mode === 'campana';
  return {
    base: './',
    plugins: [sinEmuladorXR(), react(), ...(campana ? [edicionCampana()] : [])],
    server: { host: true, allowedHosts: true },
    preview: { host: true, allowedHosts: true },
    build: { chunkSizeWarningLimit: 2500, outDir: campana ? 'dist-campana' : 'dist' },
  };
});
