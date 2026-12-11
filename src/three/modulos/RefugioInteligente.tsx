import { propuestaConfig } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { materiales } from '../util/materiales';
import { Bloque, Caja, Cartel } from '../escena/Elementos';
import { usePantallaArribos } from './PantallaArribos';

const X0 = -3.6, X1 = 3.6;
const ZF = 7.65; // frente del techo (lado calle)
const ZB = 10.95; // muro de vidrio trasero
const HT = 2.85; // altura del techo

/** Pantalla interior del refugio (solo se monta si el módulo de pantallas está activo). */
function PantallaInterior() {
  const mat = usePantallaArribos();
  return (
    <mesh position={[X1 - 0.17, 1.55, 10.15]} rotation={[0, -Math.PI / 2, 0]} material={mat}>
      <planeGeometry args={[0.85, 1.49]} />
    </mesh>
  );
}

function PuertosUSB({ x, z }: { x: number; z: number }) {
  const m = materiales('propuesta');
  return (
    <group position={[x, T.alturaCordon, z]}>
      <Caja p={[0, 0.45, 0]} s={[0.22, 0.9, 0.36]} m={m.aceroOscuro} />
      <Caja p={[-0.115, 0.68, 0]} s={[0.01, 0.2, 0.26]} m={m.plasticoGris} sombra={false} />
      {[-0.08, -0.027, 0.027, 0.08].map((dz) => (
        <Caja key={dz} p={[-0.122, 0.68, dz]} s={[0.006, 0.03, 0.035]} m={m.ledVerde} sombra={false} />
      ))}
      <Cartel texto="USB" ancho={0.2} alto={0.07} position={[-0.121, 0.8, 0]} rotation={[0, -Math.PI / 2, 0]} fondo="#12B5A6" />
    </group>
  );
}

const CZ = (ZF + ZB) / 2 + 0.1; // eje del techo
const PROF = ZB + 0.2 - ZF; // profundidad del techo

/** Techo plano en voladizo, levemente inclinado hacia la calle, con los paneles fotovoltaicos enrasados entre vigas. */
function Techo({ paneles }: { paneles: boolean }) {
  const m = materiales('propuesta');
  const L = X1 - X0, n = 7, paso = L / n;
  return (
    <group position={[0, T.alturaCordon + HT + 0.12, CZ]} rotation={[0.055, 0, 0]}>
      {/* marco perimetral */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <Caja p={[0, 0, k * (PROF / 2 - 0.05)]} s={[L, 0.14, 0.1]} m={m.aceroOscuro} />
          <Caja p={[k * (L / 2 - 0.05), 0, 0]} s={[0.1, 0.14, PROF]} m={m.aceroOscuro} />
        </group>
      ))}
      {/* vigas entre paneles */}
      {Array.from({ length: n - 1 }, (_, i) => (
        <Caja key={i} p={[X0 + (i + 1) * paso, 0, 0]} s={[0.06, 0.12, PROF - 0.2]} m={m.aceroOscuro} />
      ))}
      <Caja p={[0, 0, 0]} s={[L - 0.2, 0.1, 0.05]} m={m.aceroOscuro} />
      {/* paños: fotovoltaicos (vidrio-vidrio, se ven también desde abajo) o chapa */}
      {Array.from({ length: n }, (_, i) => [-1, 1].map((k) => (
        <mesh key={`${i}${k}`} position={[X0 + (i + 0.5) * paso, 0.02, k * (PROF / 4 - 0.02)]} material={paneles ? m.panelSolar : m.aceroOscuro} castShadow receiveShadow>
          <boxGeometry args={[paso - 0.07, 0.03, PROF / 2 - 0.16]} />
        </mesh>
      )))}
      {/* canto al frente: nombre de la parada y líneas LED */}
      <Cartel texto={propuestaConfig.nombreParada.toUpperCase()} ancho={3.4} alto={0.11} position={[0, 0, -PROF / 2 - 0.004]} rotation={[0, Math.PI, 0]} fondo="#15181c" />
      <Caja p={[0, -0.085, -PROF / 2 + 0.03]} s={[L, 0.03, 0.05]} m={m.ledCeleste} sombra={false} />
      <Caja p={[0, -0.075, -PROF / 2 + 0.3]} s={[L - 0.4, 0.02, 0.08]} m={m.ledCalido} sombra={false} />
      <Caja p={[0, -0.075, 0.45]} s={[L - 0.8, 0.02, 0.1]} m={m.ledCalido} sombra={false} />
    </group>
  );
}

/**
 * Parada Inteligente Modular: estructura de acero, vidrio laminado, techo con
 * paneles solares, banco ergonómico, carga USB y luminaria LED cálida.
 */
export function RefugioInteligente({ paneles, pantalla, soloEnergia = false }: { paneles: boolean; pantalla: boolean; soloEnergia?: boolean }) {
  const m = materiales('propuesta');
  const hc = T.alturaCordon;
  if (soloEnergia) {
    // Sin refugio: poste de carga solar independiente.
    return (
      <group name="poste-solar">
        <PuertosUSB x={-1} z={10.4} />
        <mesh position={[-1, hc + 1.5, 10.4]} material={m.aceroOscuro} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
        </mesh>
        <group position={[-1, hc + 2.65, 10.4]} rotation={[-0.4, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={m.panelSolar}>
            <planeGeometry args={[0.8, 1.2]} />
          </mesh>
        </group>
      </group>
    );
  }
  return (
    <group name="refugio-inteligente" position={[T.paradaX, 0, 0]}>
      {/* Base / plataforma */}
      <Bloque x={[X0 - 0.1, X1 + 0.1]} y={[hc, hc + 0.03]} z={[ZF + 0.6, ZB + 0.15]} m={m.hormigon} esc={1} sombra={false} />
      {/* Columnas traseras negras y ménsulas en voladizo */}
      {[X0 + 0.1, 0, X1 - 0.1].map((x) => (
        <group key={x}>
          <Caja p={[x, hc + (HT + 0.02) / 2, ZB + 0.05]} s={[0.16, HT + 0.02, 0.22]} m={m.aceroOscuro} />
          <Caja p={[x, hc + HT - 0.02, CZ + 0.15]} s={[0.1, 0.16, PROF - 0.5]} m={m.aceroOscuro} rot={[0.055, 0, 0]} />
        </group>
      ))}
      <Techo paneles={paneles} />
      {/* Fondo de vidrio laminado en paños, con zócalo y baranda negra */}
      <Bloque x={[X0 + 0.18, X1 - 0.18]} y={[hc + 0.95, hc + HT - 0.14]} z={[ZB + 0.04, ZB + 0.06]} m={m.vidrio} sombra={false} />
      <Bloque x={[X0 + 0.18, X1 - 0.18]} y={[hc + 0.86, hc + 0.95]} z={[ZB + 0.01, ZB + 0.09]} m={m.aceroOscuro} />
      <Bloque x={[X0 + 0.18, X1 - 0.18]} y={[hc + HT - 0.14, hc + HT - 0.08]} z={[ZB + 0.02, ZB + 0.08]} m={m.aceroOscuro} />
      {[-2.34, -1.17, 1.17, 2.34].map((x) => (
        <Caja key={x} p={[x, hc + (0.95 + HT - 0.14) / 2, ZB + 0.05]} s={[0.035, HT - 1.09, 0.04]} m={m.aceroOscuro} sombra={false} />
      ))}
      {[-1.75, 1.75].map((x) => (
        <Caja key={'p' + x} p={[x, hc + 0.43, ZB + 0.05]} s={[0.04, 0.86, 0.04]} m={m.aceroOscuro} />
      ))}
      {/* Lateral este: panel negro de información */}
      <Bloque x={[X1 - 0.18, X1 - 0.02]} y={[hc + 0.1, hc + HT - 0.1]} z={[9.25, ZB]} m={m.aceroOscuro} />
      {pantalla && <PantallaInterior />}
      {/* Banco de listones de madera sobre dos apoyos; el extremo oeste queda libre para silla de ruedas */}
      <group position={[0.45, hc, 10.42]}>
        {[-1.45, 1.45].map((x) => (
          <group key={x}>
            <Caja p={[x, 0.2, 0]} s={[0.1, 0.4, 0.1]} m={m.aceroOscuro} />
            <Caja p={[x, 0.41, 0]} s={[0.08, 0.04, 0.5]} m={m.aceroOscuro} />
          </group>
        ))}
        {[-0.21, -0.105, 0, 0.105, 0.21].map((dz) => (
          <Caja key={dz} p={[0, 0.46, dz]} s={[4.2, 0.055, 0.09]} m={m.madera} />
        ))}
      </group>
      {paneles && <PuertosUSB x={2.95} z={10.45} />}
      {/* Pictograma de espacio reservado */}
      <Cartel texto="ESPACIO RESERVADO" ancho={0.62} alto={0.1} position={[-2.95, hc + 1.2, ZB - 0.02]} rotation={[0, Math.PI, 0]} fondo="#0A6CC2" />
    </group>
  );
}
