import { Escena } from './three/Escena';
import { Interfaz } from './ui/Interfaz';

export default function Visor({ onVolver }: { onVolver: () => void }) {
  return (
    <div className="app">
      <Escena />
      <Interfaz onVolver={onVolver} />
    </div>
  );
}
