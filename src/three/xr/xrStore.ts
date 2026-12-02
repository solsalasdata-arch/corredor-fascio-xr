import { createXRStore } from '@react-three/xr';

/** Store WebXR (Meta Quest 3 / 3S): controles Touch Plus y seguimiento de manos, VR completo y realidad mixta. */
export const xrStore = createXRStore({
  emulate: false,
  offerSession: false,
  foveation: 0.5,
  controller: { teleportPointer: false },
  hand: { teleportPointer: false },
});

/** Cambia entre VR completo e `immersive-ar` (passthrough) cerrando la sesión actual y abriendo la otra. */
export async function cambiarModoXR(ar: boolean) {
  try { await xrStore.getState().session?.end(); } catch { /* la sesión ya estaba cerrada */ }
  try { await (ar ? xrStore.enterAR() : xrStore.enterVR()); } catch (e) { console.warn('No se pudo iniciar la sesión XR', e); }
}
