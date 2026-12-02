import { useState } from 'react';
import { Text } from '@react-three/drei';
import { propuestaConfig } from '../../config/propuestaConfig';
import { useEscena } from '../../store/useEscena';
import { FUENTE_BOLD, FUENTE_EXTRA } from '../util/fuentes';

const P = propuestaConfig.paletaCampana;

function Boton({ x, y, w, h = 0.075, texto, activo, onClick, color = P.primario }: { x: number; y: number; w: number; h?: number; texto: string; activo?: boolean; onClick: () => void; color?: string }) {
  const [hover, setHover] = useState(false);
  return (
    <group position={[x, y, 0]}>
      <mesh
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <boxGeometry args={[w, h, 0.012]} />
        <meshBasicMaterial color={activo ? color : hover ? '#2b3e5c' : '#17263d'} toneMapped={false} />
      </mesh>
      <Text font={FUENTE_BOLD} fontSize={h * 0.32} maxWidth={w * 0.92} textAlign="center" color={activo ? '#0e1a2b' : '#ffffff'} anchorX="center" anchorY="middle" position={[0, 0, 0.008]}>
        {texto}
      </Text>
    </group>
  );
}

/** Panel flotante en VR (a la altura de la cintura, gira con el jugador). */
export function PanelVR() {
  const s = useEscena();
  const wps = propuestaConfig.waypoints;
  return (
    <group position={[0, 0.98, -0.62]} rotation={[-0.55, 0, 0]}>
      <mesh position={[0, 0, -0.01]}>
        <boxGeometry args={[0.74, 0.42, 0.01]} />
        <meshBasicMaterial color={P.oscuro} transparent opacity={0.9} toneMapped={false} />
      </mesh>
      <Text font={FUENTE_EXTRA} fontSize={0.026} color="#fff" anchorX="center" position={[0, 0.18, 0.002]}>{propuestaConfig.encabezado.titulo.toUpperCase()}</Text>
      <Text font={FUENTE_BOLD} fontSize={0.014} color={P.secundario} anchorX="center" position={[0, 0.153, 0.002]}>{propuestaConfig.encabezado.subtitulo}</Text>
      <Boton x={-0.235} y={0.09} w={0.22} texto={propuestaConfig.etiquetaEstadoActual} activo={s.estado === 'actual'} color={P.alerta} onClick={() => s.setEstado('actual')} />
      <Boton x={0} y={0.09} w={0.24} texto="PROPUESTA REMODELADA" activo={s.estado === 'propuesta'} color={P.secundario} onClick={() => s.setEstado('propuesta')} />
      <Boton x={0.235} y={0.09} w={0.22} texto={propuestaConfig.etiquetaComparador} activo={s.estado === 'comparar'} color={P.acento} onClick={() => s.setEstado('comparar')} />
      {wps.map((w, i) => (
        <Boton key={w.id} x={-0.27 + i * 0.18} y={-0.005} w={0.17} h={0.08} texto={w.titulo} onClick={() => s.irAWaypoint(w.id)} />
      ))}
      <Boton x={-0.18} y={-0.11} w={0.3} texto={s.modoNav === 'recorrido' ? 'DETENER RECORRIDO' : 'RECORRIDO AUTOMÁTICO'} activo={s.modoNav === 'recorrido'} color={P.secundario} onClick={() => s.setModoNav(s.modoNav === 'recorrido' ? 'peaton' : 'recorrido')} />
      <Boton x={0.18} y={-0.11} w={0.3} texto={s.horario === 'dia' ? 'VER HORA DORADA' : s.horario === 'dorada' ? 'VER ATARDECER' : 'VER DE DÍA'} onClick={() => s.setHorario(s.horario === 'dia' ? 'dorada' : s.horario === 'dorada' ? 'tarde' : 'dia')} />
      <Text font={FUENTE_BOLD} fontSize={0.011} color="#9fb3c8" anchorX="center" position={[0, -0.18, 0.002]}>
        Joystick izq.: caminar · Joystick der.: girar · Gatillo: tocar puntos de información
      </Text>
    </group>
  );
}
