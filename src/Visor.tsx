import { useRef, useState } from 'react';
import { propuestaConfig } from './config/propuestaConfig';
import { Escena } from './three/Escena';
import { Interfaz } from './ui/Interfaz';
import { useEscena, type Horario } from './store/useEscena';

const HORARIOS: Horario[] = ['dia', 'dorada', 'noche'];

/** `luz`: horario inicial pedido por URL (`?luz=dorada`). `stand`: entra directo al Modo Stand (recorrido automático) en lugar del modo de navegación inicial. */
export default function Visor({ onVolver, stand = false, vista3D, luz }: { onVolver: () => void; stand?: boolean; vista3D?: string | null; luz?: string | null }) {
  const raiz = useRef<HTMLDivElement>(null);
  useState(() => {
    useEscena.setState({ modoNav: stand ? 'recorrido' : propuestaConfig.escena.modoInicial, waypoint: null });
    if (HORARIOS.includes(luz as Horario)) useEscena.setState({ horario: luz as Horario });
    if (!stand && vista3D) useEscena.getState().irAWaypoint(vista3D, true);
  });
  return (
    <div className="app" ref={raiz}>
      <Escena />
      <Interfaz onVolver={onVolver} onEnfocarVisor={() => raiz.current?.querySelector('canvas')?.focus()} />
    </div>
  );
}
