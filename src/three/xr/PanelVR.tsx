import { useState } from 'react';
import { Text } from '@react-three/drei';
import { propuestaConfig } from '../../config/propuestaConfig';
import { useEscena } from '../../store/useEscena';
import { FUENTE_BOLD, FUENTE_EXTRA } from '../util/fuentes';
import { solicitarXR, useSolicitudXR } from './xrStore';

const P = propuestaConfig.paletaCampana;

export function Boton({ x, y, w, h = 0.1, texto, activo, onClick, color = P.primario }: { x: number; y: number; w: number; h?: number; texto: string; activo?: boolean; onClick: () => void; color?: string }) {
  const [hover, setHover] = useState(false);
  return (
    <group position={[x, y, 0]}>
      <mesh
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <boxGeometry args={[w, h, 0.014]} />
        <meshBasicMaterial color={activo ? color : hover ? '#2b4a75' : '#16335a'} toneMapped={false} />
      </mesh>
      <Text font={FUENTE_BOLD} fontSize={Math.min(0.026, h * 0.3)} maxWidth={w * 0.9} textAlign="center" color="#ffffff" anchorX="center" anchorY="middle" position={[0, 0, 0.009]}>
        {texto}
      </Text>
    </group>
  );
}

/**
 * Panel espacial flotante (Meta Quest 3 / 3S): queda frente al usuario a la altura del pecho y se opera
 * apuntando con los controles Touch Plus o tocándolo / pellizcando con las manos.
 */
export function PanelVR() {
  const s = useEscena();
  const solicitud = useSolicitudXR((st) => st.solicitud);
  const A = 0.4, B = 0.262;
  const textoModo = (modo: 'VR' | 'AR', texto: string) =>
    solicitud?.modo !== modo ? texto : solicitud.estado === 'fallida' ? `Reintentar ${modo}` : `Abriendo ${modo}…`;
  return (
    <group position={[0, 1.12, -0.72]} rotation={[-0.42, 0, 0]}>
      <mesh position={[0, 0, -0.012]}>
        <boxGeometry args={[0.9, 0.62, 0.01]} />
        <meshBasicMaterial color={P.oscuro} transparent opacity={0.86} toneMapped={false} />
      </mesh>
      <Text font={FUENTE_EXTRA} fontSize={0.026} color="#fff" anchorX="center" position={[0, 0.265, 0.002]}>{propuestaConfig.hud.titulo} · {propuestaConfig.hud.lugar}</Text>
      {/* 1 · Estado */}
      <Boton x={-0.205} y={0.18} w={A} texto="Estado Actual" activo={s.estado === 'actual'} color={P.alerta} onClick={() => s.setEstado('actual')} />
      <Boton x={0.205} y={0.18} w={A} texto="Propuesta Morone" activo={s.estado === 'propuesta'} onClick={() => s.setEstado('propuesta')} />
      {/* 2 · Realidad mixta / VR */}
      <Boton x={-0.205} y={0.065} w={A} texto={textoModo('AR', 'Modo Realidad Mixta (AR)')} activo={s.enAR} onClick={() => { if (!s.enAR) void solicitarXR('AR'); }} />
      <Boton x={0.205} y={0.065} w={A} texto={textoModo('VR', 'Modo VR Completo')} activo={!s.enAR} onClick={() => { if (s.enAR) void solicitarXR('VR'); }} />
      {/* 3 · Iluminación */}
      <Boton x={-0.205} y={-0.05} w={A} texto="Día" activo={s.horario !== 'noche'} onClick={() => s.setHorario('dia')} />
      <Boton x={0.205} y={-0.05} w={A} texto="Noche" activo={s.horario === 'noche'} onClick={() => s.setHorario('noche')} />
      {/* 4 · Vehículos y saltos rápidos */}
      <Boton x={-0.274} y={-0.165} w={B} texto={s.vehiculos ? 'Ocultar Vehículos' : 'Ver Vehículos'} activo={!s.vehiculos} onClick={() => s.setVehiculos(!s.vehiculos)} />
      <Boton x={0} y={-0.165} w={B} texto="Parada Educativa" activo={s.waypoint?.id === 'refugio'} onClick={() => s.irAWaypoint('refugio')} />
      <Boton x={0.274} y={-0.165} w={B} texto="Ascensor Urbano 2" activo={s.waypoint?.id === 'ascensor'} onClick={() => s.irAWaypoint('ascensor')} />
      <Text font={FUENTE_BOLD} fontSize={0.013} color="#9fb3c8" anchorX="center" position={[0, -0.262, 0.002]}>
        Apuntá y apretá el gatillo, o tocá el botón con la mano · Joystick izq.: caminar · der.: girar
      </Text>
    </group>
  );
}
