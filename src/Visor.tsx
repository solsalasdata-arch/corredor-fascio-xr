import { useRef, useState } from 'react';
import { Escena } from './three/Escena';
import { Interfaz } from './ui/Interfaz';
import { useEscena } from './store/useEscena';

/** `stand`: entra directo al Modo Stand (recorrido automático) en lugar del modo de navegación inicial. */
export default function Visor({ onVolver, stand = false }: { onVolver: () => void; stand?: boolean }) {
  const raiz = useRef<HTMLDivElement>(null);
  useState(() => { if (stand) useEscena.getState().setModoNav('recorrido'); });
  return (
    <div className="app" ref={raiz}>
      <Escena />
      <Interfaz onVolver={onVolver} onEnfocarVisor={() => raiz.current?.querySelector('canvas')?.focus()} />
    </div>
  );
}
