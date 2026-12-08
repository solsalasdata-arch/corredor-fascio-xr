import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { Environment } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { T } from '../../config/trazado';
import { muestraActual, muestraPropuesta, useEscena } from '../../store/useEscena';
import { aleatorio } from '../util/geometria';
import { aplicarHorario } from '../util/materiales';
import { HDRI } from '../util/fuentes';
import { decodificarSinXR } from '../util/gainmapSinXR';

/** Presets de iluminación: día despejado, hora dorada, atardecer y noche. */
const PRESETS = {
  dia: { env: 1, fondo: 1, niebla: '#c9d6e0', sol: [-28, 60, -38], intensidadSol: 3.2, colorSol: '#fff6e8', spot: 6, sodio: 0 },
  dorada: { env: 0.7, fondo: 1, niebla: '#d9b394', sol: [-80, 18, -36], intensidadSol: 2.9, colorSol: '#ffb36b', spot: 14, sodio: 8 },
  tarde: { env: 0.32, fondo: 0.8, niebla: '#c79c86', sol: [-70, 16, -45], intensidadSol: 1.2, colorSol: '#ffb27a', spot: 45, sodio: 30 },
  noche: { env: 0.55, fondo: 0.9, niebla: '#0a1526', sol: [60, 70, -40], intensidadSol: 0.22, colorSol: '#9db6ff', spot: 70, sodio: 0 },
} as const;

/** Foco de luminaria (apunta hacia abajo, sin sombras) para el Modo Noche. */
function Foco({ p, color, intensidad = 260, angulo = 1.05 }: { p: [number, number, number]; color: string; intensidad?: number; angulo?: number }) {
  const luz = useMemo(() => {
    const l = new THREE.SpotLight(color, intensidad, 26, angulo, 0.85, 1.5);
    l.target.position.set(0, -10, 0);
    l.add(l.target);
    return l;
  }, [color, intensidad, angulo]);
  return <primitive object={luz} position={p} />;
}

/** Cerros de fondo (paisaje del valle de Jujuy). */
function Cerros() {
  const geos = useMemo(() => {
    const r = aleatorio(9);
    return Array.from({ length: 16 }, (_, i) => {
      const lado = i % 2 ? 1 : -1;
      const g = new THREE.ConeGeometry(70 + r() * 80, 38 + r() * 60, 28, 8);
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        if (pos.getY(k) > -g.parameters.height / 2 + 0.1) {
          pos.setX(k, pos.getX(k) * (0.8 + r() * 0.4));
          pos.setZ(k, pos.getZ(k) * (0.8 + r() * 0.4));
          pos.setY(k, pos.getY(k) + (r() - 0.5) * 8);
        }
      }
      g.computeVertexNormals();
      return { g, p: [-400 + i * 55 + r() * 30, g.parameters.height / 2 - 8, lado * (230 + r() * 120)] as [number, number, number] };
    });
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#66705a', roughness: 1 }), []);
  return <group>{geos.map((c, i) => <mesh key={i} geometry={c.g} position={c.p} material={mat} />)}</group>;
}

/** Iluminación: HDRI diurno/vespertino, sol con sombras suaves y luces puntuales de la parada. */
export function Entorno() {
  const horario = useEscena((s) => s.horario);
  const estado = useEscena((s) => s.estado);
  const vistaTecnica = useEscena((s) => s.vistaTecnica);
  const enXR = useEscena((s) => s.enXR);
  const enAR = useEscena((s) => s.enAR);
  const sol = useRef<THREE.DirectionalLight>(null);
  const gl = useThree((s) => s.gl);
  const extensiones = useMemo(() => decodificarSinXR(gl), [gl]);
  const pr = PRESETS[horario];
  useEffect(() => aplicarHorario(horario), [horario]);
  useEffect(() => {
    const l = sol.current;
    if (!l) return;
    l.target.position.set(0, 0, 4);
    l.target.updateMatrixWorld();
  }, []);
  const prop = muestraPropuesta(estado), act = muestraActual(estado);
  const sombra = enXR ? 1024 : 2048;
  return (
    <>
      <Environment key={horario} files={HDRI[horario]} extensions={extensiones} background={!vistaTecnica && !enAR} environmentIntensity={pr.env} backgroundIntensity={pr.fondo} />
      {!enAR && <fogExp2 attach="fog" args={[pr.niebla, horario === 'noche' ? 0.0022 : 0.0011]} />}
      <directionalLight
        ref={sol}
        position={pr.sol}
        intensity={pr.intensidadSol}
        color={pr.colorSol}
        castShadow
        shadow-mapSize={[sombra, sombra]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={4}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={1}
        shadow-camera-far={220}
      />
      {/* Luz LED cálida del refugio (propuesta) */}
      <spotLight position={[T.paradaX, 2.9, -9.2]} angle={1.1} penumbra={0.8} distance={12} decay={1.6} color="#ffd59a" intensity={prop ? pr.spot : 0} target-position={[T.paradaX, 0, -9.2]} />
      {/* Luminaria de sodio existente (estado actual) */}
      <pointLight position={[12, 7.6, 7.6]} distance={18} decay={1.5} color="#ff9a3c" intensity={act ? pr.sodio : 0} />
      {/* Modo Noche: farolas de Av. Fascio y de la explanada del Ascensor encendidas */}
      {horario === 'noche' && !enAR && (
        <>
          {[-85, -45, 12, 55].map((x) => <Foco key={'n' + x} p={[x, 7.7, -8.1]} color="#ffb469" />)}
          {prop && [-64, -28, 13, 40].map((x) => <Foco key={'p' + x} p={[x, 6.8, T.cordonPropuesta - 1]} color="#ffe9c8" />)}
          {!prop && [-48, 12, 52].map((x) => <Foco key={'a' + x} p={[x, 7.7, 8.05]} color="#ffa24d" />)}
          <Foco p={[-27.2, 5.8, -10]} color="#fff1dc" intensidad={200} />
          <Foco p={[-10.4, 5.8, -18.5]} color="#fff1dc" intensidad={200} />
        </>
      )}
      {!enAR && <Cerros />}
    </>
  );
}
