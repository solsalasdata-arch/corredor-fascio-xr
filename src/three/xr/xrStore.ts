import { createXRStore } from '@react-three/xr';

/**
 * Solo en `npm run dev`: con `?emular=quest3` se inyecta el emulador de Meta Quest 3 (IWER) para probar
 * la sesión de realidad mixta sin casco. En el build de producción el emulador ni siquiera se publica
 * (ver `sinEmuladorXR` en vite.config.ts).
 */
const emularQuest = import.meta.env.DEV && typeof location !== 'undefined'
  && new URLSearchParams(location.search).get('emular') === 'quest3';

/** Store WebXR (Meta Quest 3 / 3S): controles Touch Plus y seguimiento de manos, VR completo y realidad mixta. */
export const xrStore = createXRStore({
  emulate: false,
  offerSession: false,
  // Modelos de los controles del Quest 2/3/3S/Pro y de las manos servidos por la propia app (sin depender del CDN ni
  // del wifi del lugar). Los demás controles (p. ej. Quest 1) siguen viniendo de jsDelivr: ver public/xr-perfiles/profilesList.json.
  baseAssetPath: typeof document === 'undefined' ? undefined : new URL('xr-perfiles/', document.baseURI).href,
  foveation: 0.5,
  controller: { teleportPointer: false },
  hand: { teleportPointer: false },
});

/** Cambia entre VR completo e `immersive-ar` (passthrough) cerrando la sesión actual y abriendo la otra. */
export async function cambiarModoXR(ar: boolean) {
  try { await xrStore.getState().session?.end(); } catch { /* la sesión ya estaba cerrada */ }
  try { await (ar ? xrStore.enterAR() : xrStore.enterVR()); } catch (e) { console.warn('No se pudo iniciar la sesión XR', e); }
}

/**
 * Se resuelve cuando `navigator.xr` ya es el definitivo: al instante en uso normal y, con `?emular=quest3`,
 * cuando IWER terminó de instalarse. Consultar la disponibilidad de AR/VR recién después.
 */
export const xrListo: Promise<void> = emularQuest
  // IWER reemplaza el navigator.xr del navegador (Chrome trae uno propio sin visor conectado).
  ? Promise.all([import('iwer'), import('../../store/useEscena')]).then(([{ XRDevice, metaQuest3 }, { useEscena }]) => {
    const casco = new XRDevice(metaQuest3);
    casco.installRuntime({ forceInstall: true });
    // Acceso para el guion de prueba (scripts/probar-casco.mjs).
    (window as unknown as Record<string, unknown>).__pruebaXR = { casco, xrStore, useEscena, cambiarModoXR };
  })
  : Promise.resolve();
