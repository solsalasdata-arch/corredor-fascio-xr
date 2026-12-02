import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base './' permite servir el build desde cualquier carpeta o subruta (zip, hosting estático).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: true, allowedHosts: true },
  preview: { host: true, allowedHosts: true },
  build: { chunkSizeWarningLimit: 2500 },
});
