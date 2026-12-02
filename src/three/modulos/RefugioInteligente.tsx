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

/** Paneles fotovoltaicos sobre el techo. */
function PanelesSolares() {
  const m = materiales('propuesta');
  const paneles: [number, number][] = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) paneles.push([X0 + 0.32 + i * 1.0 + 0.5, ZF + 0.15 + j * 1.62 + 0.8]);
  return (
    <group position={[0, HT + 0.13, 0]}>
      {paneles.map(([x, z], i) => (
        <group key={i} position={[x, 0.06, z]} rotation={[-0.09, 0, 0]}>
          <Caja p={[0, -0.02, 0]} s={[0.96, 0.04, 1.56]} m={m.acero} />
          <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.panelSolar} receiveShadow>
            <planeGeometry args={[0.94, 1.54]} />
          </mesh>
        </group>
      ))}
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
      {/* Columnas traseras y ménsulas en voladizo */}
      {[X0 + 0.15, 0, X1 - 0.15].map((x) => (
        <group key={x}>
          <Caja p={[x, hc + HT / 2, ZB + 0.05]} s={[0.12, HT, 0.16]} m={m.acero} />
          <Caja p={[x, HT - 0.02 + hc, (ZF + ZB) / 2 + 0.1]} s={[0.1, 0.16, ZB - ZF]} m={m.aceroOscuro} />
        </group>
      ))}
      {/* Techo */}
      <Bloque x={[X0, X1]} y={[hc + HT + 0.05, hc + HT + 0.15]} z={[ZF, ZB + 0.2]} m={m.aceroOscuro} />
      <Bloque x={[X0, X1]} y={[hc + HT + 0.04, hc + HT + 0.05]} z={[ZF + 0.02, ZB + 0.18]} m={m.figura} sombra={false} />
      {/* Fascia con color de campaña */}
      <Bloque x={[X0 - 0.02, X1 + 0.02]} y={[hc + HT - 0.05, hc + HT + 0.17]} z={[ZF - 0.06, ZF]} m={m.aceroPintado} />
      <Cartel texto={propuestaConfig.nombreParada.toUpperCase()} ancho={4.2} alto={0.15} position={[0, hc + HT + 0.06, ZF - 0.065]} rotation={[0, Math.PI, 0]} fondo={propuestaConfig.paletaCampana.primario} />
      {/* Tira LED celeste en la cenefa (iluminación arquitectónica nocturna) */}
      <Bloque x={[X0, X1]} y={[hc + HT - 0.1, hc + HT - 0.055]} z={[ZF - 0.07, ZF - 0.01]} m={m.ledCeleste} sombra={false} />
      <Bloque x={[X0, X1]} y={[hc + HT + 0.17, hc + HT + 0.2]} z={[ZF - 0.05, ZF - 0.01]} m={m.ledCalido} sombra={false} />
      {/* Luminaria LED cálida integrada */}
      <Bloque x={[X0 + 0.2, X1 - 0.2]} y={[hc + HT + 0.0, hc + HT + 0.04]} z={[ZF + 0.12, ZF + 0.22]} m={m.ledCalido} sombra={false} />
      <Bloque x={[X0 + 0.4, X1 - 0.4]} y={[hc + HT + 0.0, hc + HT + 0.04]} z={[9.6, 9.75]} m={m.ledCalido} sombra={false} />
      {/* Muro trasero de vidrio laminado con banda serigrafiada */}
      <Bloque x={[X0 + 0.22, X1 - 0.22]} y={[hc + 0.12, hc + HT - 0.12]} z={[ZB - 0.01, ZB + 0.01]} m={m.vidrio} sombra={false} />
      <Bloque x={[X0 + 0.22, X1 - 0.22]} y={[hc + 1.35, hc + 1.43]} z={[ZB - 0.015, ZB + 0.015]} m={m.acento} sombra={false} />
      {/* Lateral oeste: vidrio */}
      <Bloque x={[X0 + 0.1, X0 + 0.12]} y={[hc + 0.12, hc + HT - 0.12]} z={[9.2, ZB]} m={m.vidrio} sombra={false} />
      {/* Lateral este: panel de información */}
      <Bloque x={[X1 - 0.16, X1 - 0.1]} y={[hc + 0.1, hc + HT - 0.1]} z={[9.25, ZB]} m={m.aceroOscuro} />
      {pantalla && <PantallaInterior />}
      {/* Banco ergonómico con apoyabrazos */}
      <group position={[-0.2, hc, 10.45]}>
        {[-2.55, -1.3, 0, 1.3, 2.55].map((x) => (
          <Caja key={x} p={[x, 0.22, 0]} s={[0.06, 0.44, 0.42]} m={m.acero} />
        ))}
        {[-0.12, 0, 0.12].map((dz) => (
          <Caja key={dz} p={[0, 0.46, dz]} s={[5.2, 0.04, 0.1]} m={m.madera} />
        ))}
        {[0.55, 0.72].map((y) => (
          <Caja key={y} p={[0, y, 0.26]} s={[5.2, 0.1, 0.03]} m={m.madera} rot={[-0.18, 0, 0]} />
        ))}
        {[-1.3, 1.3].map((x) => (
          <Caja key={'a' + x} p={[x, 0.66, -0.02]} s={[0.05, 0.04, 0.36]} m={m.acero} />
        ))}
      </group>
      {paneles && <PuertosUSB x={2.95} z={10.45} />}
      {paneles && <PanelesSolares />}
      {/* Pictograma de espacio reservado */}
      <Cartel texto="ESPACIO RESERVADO" ancho={0.62} alto={0.1} position={[-2.95, hc + 1.2, ZB - 0.02]} rotation={[0, Math.PI, 0]} fondo="#0A6CC2" />
    </group>
  );
}
