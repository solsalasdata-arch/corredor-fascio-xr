import { useRef, useState } from 'react';
import { propuestaConfig } from './config/propuestaConfig';
import { Escena } from './three/Escena';
import { Interfaz } from './ui/Interfaz';
import { useEscena } from './store/useEscena';

/** `stand`: entra directo al Modo Stand (recorrido automático) en lugar del modo de navegación inicial. */
export default function Visor({ onVolver, stand = false, vista3D }: { onVolver: () => void; stand?: boolean; vista3D?: string | null }) {
  const raiz = useRef<HTMLDivElement>(null);
  useState(() => {
    const st = useEscena.getState();
    const vista = propuestaConfig.waypoints.find((w) => w.id === vista3D);
    if (stand) st.setModoNav('recorrido');
    else if (vista) {
      st.setModoNav(vista.modoSugerido);
      st.irAWaypoint(vista.id);
    }
  });
  return (
    <div className="app" ref={raiz}>
      <Escena />
      <Interfaz onVolver={onVolver} onEnfocarVisor={() => raiz.current?.querySelector('canvas')?.focus()} />
    </div>
  );
}
