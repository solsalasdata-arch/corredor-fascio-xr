import { useRef, useState } from 'react';
import { propuestaConfig } from './config/propuestaConfig';
import { Escena } from './three/Escena';
import { Interfaz } from './ui/Interfaz';
import { useEscena } from './store/useEscena';

/** `stand`: entra directo al Modo Stand (recorrido automático) en lugar del modo de navegación inicial. */
export default function Visor({ onVolver, stand = false, vista3D }: { onVolver: () => void; stand?: boolean; vista3D?: string | null }) {
  const raiz = useRef<HTMLDivElement>(null);
  useState(() => {
    useEscena.setState({ modoNav: stand ? 'recorrido' : propuestaConfig.escena.modoInicial, waypoint: null });
    if (!stand && vista3D) useEscena.getState().irAWaypoint(vista3D, true);
  });
  return (
    <div className="app" ref={raiz}>
      <Escena />
      <Interfaz onVolver={onVolver} onEnfocarVisor={() => raiz.current?.querySelector('canvas')?.focus()} />
    </div>
  );
}
