import * as THREE from 'three';
import { propuestaConfig } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { materiales } from '../util/materiales';
import { Bloque, Caja, Cartel } from '../escena/Elementos';
import { usePantallaArribos } from './PantallaArribos';
import { paradaSkp, type ParteSkp } from './paradaSkp';

// Geometría real del modelo de la arquitecta (PARADA 3D.skp), ver paradaSkp.ts. Medidas en metros.
const ZB = 10.95; // plano del bastidor trasero
const ANCHO = 2.5;
const PASO = 3.5; // separación entre módulos en fila
const TECHO_X: [number, number] = [-1.95, 1.25]; // el techo (3,20 m) vuela 0,70 m hacia un lado
const PEND = Math.atan2(0.205, 1.559); // pendiente del techo, sube hacia la calle
const LARGO_TECHO = Math.hypot(0.205, 1.559);
const VANOS: [number, number][] = [[0.04, 0.541], [0.58, 1.06], [1.099, 1.58], [1.619, 2.1], [2.139, 2.62], [2.659, 3.16]];

const cacheGeo = new Map<string, THREE.BufferGeometry>();
/** Malla de una parte del .skp, con normales planas y UV proyectadas por cara. */
function geoSkp(variante: 'A' | 'B', parte: ParteSkp) {
  const k = variante + parte;
  let g = cacheGeo.get(k);
  if (!g) {
    const pos = new Float32Array(paradaSkp[variante][parte] ?? []);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const n = g.getAttribute('normal'), uv = new Float32Array((pos.length / 3) * 2);
    for (let i = 0; i < pos.length / 3; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const [u, v] = ax >= ay && ax >= az ? [2, 1] : ay >= az ? [0, 2] : [0, 1];
      uv[i * 2] = pos[i * 3 + u];
      uv[i * 2 + 1] = pos[i * 3 + v];
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    cacheGeo.set(k, g);
  }
  return g;
}

/** Pantalla de arribos sobre el paño de información del módulo B (solo si el módulo de pantallas está activo). */
function PantallaInterior() {
  const mat = usePantallaArribos();
  return (
    <mesh position={[0.945, 1.5, -0.052]} rotation={[0, Math.PI, 0]} material={mat}>
      <planeGeometry args={[0.41, 0.72]} />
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

/**
 * Un módulo de parada con la geometría del .skp: bastidor de tubo 80×80, vidrio de seguridad, banco de
 * madera en voladizo y techo a un agua. Variante A: cerramiento lateral y parante delantero; B: paño de información.
 * De las fotos de referencia: paños fotovoltaicos, pantalla de arribos, lateral vidriado y LED cálido.
 */
function Modulo({ variante, paneles, pantalla, nombre }: { variante: 'A' | 'B'; paneles: boolean; pantalla: boolean; nombre: boolean }) {
  const m = materiales('propuesta');
  return (
    <group>
      <mesh geometry={geoSkp(variante, 'metal')} material={m.paradaMetal} castShadow receiveShadow />
      <mesh geometry={geoSkp(variante, 'madera')} material={m.paradaMadera} castShadow receiveShadow />
      <mesh geometry={geoSkp(variante, 'vidrio')} material={m.paradaVidrio} />
      <mesh geometry={geoSkp(variante, 'panel')} material={variante === 'A' ? m.paradaVidrio : m.paradaMetal} castShadow={variante === 'B'} />
      {variante === 'B' && pantalla && <PantallaInterior />}
      <group position={[0, 2.358, 0.004]} rotation={[PEND, 0, 0]}>
        {VANOS.map(([a, b]) => (
          <mesh key={a} position={[1.25 - (a + b) / 2, -0.004, -LARGO_TECHO / 2]} material={paneles ? m.panelSolar : m.paradaVidrio} castShadow={paneles} receiveShadow>
            <boxGeometry args={[b - a, 0.012, LARGO_TECHO - 0.08]} />
          </mesh>
        ))}
        <Caja p={[-0.35, -0.048, -LARGO_TECHO + 0.1]} s={[2.9, 0.012, 0.04]} m={m.ledCalido} sombra={false} />
        {nombre && <Cartel texto={propuestaConfig.nombreParada.toUpperCase()} ancho={2.6} alto={0.085} position={[-0.35, -0.065, -LARGO_TECHO - 0.004]} rotation={[0, Math.PI, 0]} fondo="#15181c" />}
      </group>
      <Caja p={[0, 2.226, -0.02]} s={[ANCHO - 0.3, 0.012, 0.04]} m={m.ledCalido} sombra={false} />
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
  // El techo vuela hacia -X, así que la fila se corre 0,35 m para quedar centrada en la parada.
  const xs = Array.from({ length: modulos }, (_, i) => (i - (modulos - 1) / 2) * PASO + 0.35);
  const ultimo = modulos - 1;
  return (
    <group name="refugio-inteligente" position={[T.paradaX, 0, 0]}>
      <Bloque x={[xs[0] + TECHO_X[0], xs[ultimo] + TECHO_X[1]]} y={[hc, hc + 0.03]} z={[ZB - 1.6, ZB + 0.15]} m={m.hormigon} esc={1} sombra={false} />
      {xs.map((x, i) => (
        <group key={x} position={[x, hc, ZB]}>
          <Modulo variante={i === ultimo ? 'A' : 'B'} paneles={paneles} pantalla={pantalla} nombre={i === Math.floor(modulos / 2)} />
        </group>
      ))}
      {paneles && <PuertosUSB x={xs[ultimo] + ANCHO / 2 + 0.3} z={ZB - 0.25} />}
      <Cartel texto="ESPACIO RESERVADO" ancho={0.62} alto={0.1} position={[xs[0] + TECHO_X[0] - 0.4, hc + 0.03, ZB - 0.7]} rotation={[-Math.PI / 2, 0, Math.PI]} fondo="#0A6CC2" />
    </group>
  );
}
