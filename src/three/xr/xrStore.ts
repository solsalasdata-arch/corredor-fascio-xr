import { createXRStore } from '@react-three/xr';
import { create } from 'zustand';

/** Store WebXR (Meta Quest 3 / 3S): controles Touch Plus y seguimiento de manos, VR completo y realidad mixta. */
export const xrStore = createXRStore({
  emulate: false,
  offerSession: false,
  foveation: 0.5,
  controller: { teleportPointer: false },
  hand: { teleportPointer: false },
});

type Modo = 'VR' | 'AR';
type Solicitud = { modo: Modo; estado: 'pendiente' | 'fallida' };
export const useSolicitudXR = create<{ solicitud: Solicitud | null }>(() => ({ solicitud: null }));

export async function solicitarXR(modo: Modo) {
  if (useSolicitudXR.getState().solicitud?.estado === 'pendiente') return;
  useSolicitudXR.setState({ solicitud: { modo, estado: 'pendiente' } });
  try {
    const anterior = xrStore.getState().session;
    if (anterior) await anterior.end();
    await (modo === 'AR' ? xrStore.enterAR() : xrStore.enterVR());
    useSolicitudXR.setState({ solicitud: null });
  } catch {
    useSolicitudXR.setState({ solicitud: { modo, estado: 'fallida' } });
  }
}

export async function cerrarSesionXR() {
  try { await xrStore.getState().session?.end(); } catch { /* La sesión puede haber terminado al perder el contexto. */ }
}
