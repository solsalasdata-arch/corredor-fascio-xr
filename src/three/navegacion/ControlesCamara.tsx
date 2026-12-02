import { useEscena } from '../../store/useEscena';
import { ControlOrbital } from './ControlOrbital';
import { ControlPeaton } from './ControlPeaton';
import { RecorridoAutomatico } from './RecorridoAutomatico';

/** Selecciona el control de cámara según el modo (fuera de VR). */
export function ControlesCamara() {
  const modo = useEscena((s) => s.modoNav);
  const enXR = useEscena((s) => s.enXR);
  if (enXR) return null;
  if (modo === 'orbital') return <ControlOrbital />;
  if (modo === 'peaton') return <ControlPeaton />;
  return <RecorridoAutomatico />;
}
