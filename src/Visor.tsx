import { useState } from 'react';
import { Escena } from './three/Escena';
import { Interfaz } from './ui/Interfaz';
import { useEscena } from './store/useEscena';

/** `stand`: entra directo al Modo Stand (recorrido automático) en lugar del modo de navegación inicial. */
export default function Visor({ onVolver, stand = false }: { onVolver: () => void; stand?: boolean }) {
  useState(() => { if (stand) useEscena.getState().setModoNav('recorrido'); });
  return (
    <div className="app">
      <Escena />
      <Interfaz onVolver={onVolver} />
    </div>
  );
}
