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
    st.setModoNav(stand ? 'recorrido' : propuestaConfig.escena.modoInicial);
    if (!stand && vista3D) st.irAWaypoint(vista3D, true);
  });
  return (
    <div className="app" ref={raiz}>
      <Escena />
      <Interfaz onVolver={onVolver} onEnfocarVisor={() => raiz.current?.querySelector('canvas')?.focus()} />
    </div>
  );
}
