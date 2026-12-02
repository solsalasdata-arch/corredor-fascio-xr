import { T } from '../../config/trazado';
import { aleatorio } from '../util/geometria';
import { Arbol } from '../escena/Elementos';

const POSICIONES = [-136, -120, -100, -80, -60, -46, -30, 18, 44, 56, 68, 98, 128, 150];

/** Arbolado nuevo con cazuelas: lapachos y especies nativas. */
export function Arbolado({ proporcionLapachos }: { proporcionLapachos: number }) {
  const r = aleatorio(77);
  return (
    <group name="arbolado">
      {POSICIONES.map((x, i) => (
        <Arbol key={x} position={[x, T.alturaCordon, -T.cordonPropuesta - 1.1]} tipo={r() < proporcionLapachos ? 'lapacho' : 'verde'} escala={0.95 + r() * 0.2} semilla={20 + i} cazuela />
      ))}
    </group>
  );
}
