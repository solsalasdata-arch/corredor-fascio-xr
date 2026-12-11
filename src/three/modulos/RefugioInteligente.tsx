import { propuestaConfig } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { materiales } from '../util/materiales';
import { Bloque, Caja, Cartel } from '../escena/Elementos';
import { usePantallaArribos } from './PantallaArribos';

// Medidas tomadas del modelo de la arquitecta (PARADA 3D.skp), en metros.
const ZB = 10.95; // plano del bastidor trasero
const ANCHO = 2.5; // bastidor trasero
const ALTO = 2.313;
const TUBO = 0.08;
const TECHO_ANCHO = 3.2, TECHO_PROF = 1.6, TECHO_SUBE = 0.21, TUBO_TECHO = 0.04;
const PASO = 3.5; // separación entre módulos en fila
const PANEL_X: [number, number] = [0.37, 1.17]; // paño opaco (pantalla de arribos)
const VIDRIO_X: [number, number] = [-1.17, 0.29];

/** Pantalla de arribos sobre el paño opaco (solo se monta si el módulo de pantallas está activo). */
function PantallaInterior() {
  const mat = usePantallaArribos();
  return (
    <mesh position={[(PANEL_X[0] + PANEL_X[1]) / 2, 1.47, -0.035]} rotation={[0, Math.PI, 0]} material={mat}>
      <planeGeometry args={[0.66, 1.157]} />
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

/** Techo a un agua que sube hacia la calle: marco de tubo, 5 correas y 6 paños fotovoltaicos (o vidrio). */
function Techo({ paneles, nombre }: { paneles: boolean; nombre: boolean }) {
  const m = materiales('propuesta');
  const t = TUBO_TECHO, L = TECHO_ANCHO, P = TECHO_PROF;
  const largo = Math.hypot(P, TECHO_SUBE);
  const correas = [-1.04, -0.52, 0, 0.52, 1.04];
  const bordes = [-L / 2 + t, ...correas, L / 2 - t];
  return (
    <group position={[0, ALTO + 0.025, 0.1]} rotation={[Math.atan2(TECHO_SUBE, P), 0, 0]}>
      {[0, -largo].map((z) => <Caja key={z} p={[0, 0, z + (z ? t / 2 : -t / 2)]} s={[L, t, t]} m={m.aceroOscuro} />)}
      {[-1, 1].map((k) => <Caja key={k} p={[k * (L / 2 - t / 2), 0, -largo / 2]} s={[t, t, largo]} m={m.aceroOscuro} />)}
      {correas.map((x) => <Caja key={x} p={[x, 0, -largo / 2]} s={[t, t, largo - 2 * t]} m={m.aceroOscuro} />)}
      {bordes.slice(0, -1).map((x, i) => (
        <mesh key={i} position={[(x + bordes[i + 1]) / 2, t / 2 + 0.006, -largo / 2]} material={paneles ? m.panelSolar : m.vidrio} castShadow={paneles} receiveShadow>
          <boxGeometry args={[bordes[i + 1] - x - 0.02, 0.012, largo - 2 * t]} />
        </mesh>
      ))}
      {nombre && <Cartel texto={propuestaConfig.nombreParada.toUpperCase()} ancho={2.6} alto={0.085} position={[0, -0.07, -largo - 0.004]} rotation={[0, Math.PI, 0]} fondo="#15181c" />}
      <Caja p={[0, -t / 2 - 0.008, -largo + 0.12]} s={[L - 0.3, 0.014, 0.05]} m={m.ledCalido} sombra={false} />
      <Caja p={[0, -t / 2 - 0.008, -0.55]} s={[L - 0.9, 0.014, 0.05]} m={m.ledCalido} sombra={false} />
    </group>
  );
}

/** Un módulo de parada: bastidor trasero de tubo 80×80, paño opaco, vidrio de seguridad, lateral vidriado y banco de madera. */
function Modulo({ paneles, pantalla, nombre }: { paneles: boolean; pantalla: boolean; nombre: boolean }) {
  const m = materiales('propuesta');
  const xp = ANCHO / 2 - TUBO / 2;
  const yInf = 0.66, ySup = ALTO - TUBO / 2;
  const altoFrente = 2.382;
  return (
    <group>
      {/* Bastidor trasero */}
      {[-xp, xp].map((x) => <Caja key={x} p={[x, ALTO / 2, 0]} s={[TUBO, ALTO, TUBO]} m={m.aceroOscuro} />)}
      {[yInf, ySup].map((y) => <Caja key={y} p={[0, y, 0]} s={[ANCHO - 2 * TUBO, TUBO, TUBO]} m={m.aceroOscuro} />)}
      <Caja p={[0.33, (yInf + ySup) / 2, 0]} s={[TUBO, ySup - yInf - TUBO, TUBO]} m={m.aceroOscuro} />
      <Bloque x={PANEL_X} y={[yInf + 0.04, ySup - 0.04]} z={[-0.03, 0.03]} m={m.aceroOscuro} />
      <Bloque x={VIDRIO_X} y={[yInf + 0.04, ySup - 0.04]} z={[-0.005, 0.005]} m={m.vidrio} sombra={false} />
      {pantalla && <PantallaInterior />}
      {/* Lateral: parante delantero, travesaños y vidrio */}
      <Caja p={[-xp, altoFrente / 2, -0.66]} s={[TUBO, altoFrente, TUBO]} m={m.aceroOscuro} />
      {[yInf, ALTO - 0.02].map((y) => <Caja key={y} p={[-xp, y, -0.33]} s={[TUBO, TUBO, 0.58]} m={m.aceroOscuro} />)}
      <Bloque x={[-xp - 0.003, -xp + 0.003]} y={[yInf + 0.04, ALTO - 0.06]} z={[-0.62, -0.04]} m={m.vidrio} sombra={false} />
      <Techo paneles={paneles} nombre={nombre} />
      {/* Banco 1,62 × 0,45 m de madera sobre dos patas, bajo el paño vidriado */}
      <group position={[-0.36, 0, -0.3]}>
        {[-0.6, 0.6].map((x) => (
          <group key={x}>
            <Caja p={[x, 0.21, 0]} s={[0.05, 0.42, 0.05]} m={m.aceroOscuro} />
            <Caja p={[x, 0.42, 0.02]} s={[0.05, 0.03, 0.48]} m={m.aceroOscuro} />
          </group>
        ))}
        {[-0.171, -0.057, 0.057, 0.171].map((dz) => (
          <Caja key={dz} p={[0, 0.46, dz]} s={[1.62, 0.05, 0.108]} m={m.madera} />
        ))}
      </group>
    </group>
  );
}

/**
 * Parada Inteligente Modular: módulos en fila según el modelo de la arquitecta, con
 * techo fotovoltaico, pantalla de arribos, banco de madera, carga USB y LED cálido.
 */
export function RefugioInteligente({ paneles, pantalla, soloEnergia = false, modulos = 3 }: { paneles: boolean; pantalla: boolean; soloEnergia?: boolean; modulos?: number }) {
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
  const xs = Array.from({ length: modulos }, (_, i) => (i - (modulos - 1) / 2) * PASO);
  const medio = TECHO_ANCHO / 2 + xs[xs.length - 1];
  return (
    <group name="refugio-inteligente" position={[T.paradaX, 0, 0]}>
      <Bloque x={[-medio, medio]} y={[hc, hc + 0.03]} z={[ZB - 1.6, ZB + 0.15]} m={m.hormigon} esc={1} sombra={false} />
      {xs.map((x, i) => (
        <group key={x} position={[x, hc, ZB]}>
          <Modulo paneles={paneles} pantalla={pantalla} nombre={i === Math.floor(modulos / 2)} />
        </group>
      ))}
      {paneles && <PuertosUSB x={xs[xs.length - 1] + ANCHO / 2 + 0.25} z={ZB - 0.25} />}
      <Cartel texto="ESPACIO RESERVADO" ancho={0.62} alto={0.1} position={[xs[0] - ANCHO / 2 - 0.4, hc + 0.03, ZB - 0.7]} rotation={[-Math.PI / 2, 0, Math.PI]} fondo="#0A6CC2" />
    </group>
  );
}
