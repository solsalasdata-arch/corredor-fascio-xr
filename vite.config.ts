import react from '@vitejs/plugin-react';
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

// base './' permite servir el build desde cualquier carpeta o subruta (zip, hosting estático).
export default defineConfig({
  base: './',
  plugins: [sinEmuladorXR(), react()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
  build: { chunkSizeWarningLimit: 2500 },
});
