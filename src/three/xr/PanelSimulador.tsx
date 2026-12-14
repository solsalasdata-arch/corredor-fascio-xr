import * as THREE from 'three';
import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { propuestaConfig } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { useEscena } from '../../store/useEscena';
import { FUENTE_BOLD, FUENTE_EXTRA } from '../util/fuentes';
import { Boton } from './PanelVR';

const P = propuestaConfig.paletaCampana;

/** Marca en el piso del objeto virtual anclado (parada nueva) durante el passthrough simulado. */
function AnclaAR() {
  const y = T.alturaCordon + 0.02, x0 = T.paradaX - 5.2, x1 = T.paradaX + 5.2, z0 = -12.1, z1 = -7.4, g = 0.06;
  const lados: [number, number, number, number][] = [
    [(x0 + x1) / 2, z0, x1 - x0, g], [(x0 + x1) / 2, z1, x1 - x0, g], [x0, (z0 + z1) / 2, g, z1 - z0], [x1, (z0 + z1) / 2, g, z1 - z0],
  ];
  return (
    <group>
      {lados.map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, 0.01, d]} />
          <meshBasicMaterial color={P.primario} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Simulador de visor en la computadora: menú espacial a distancia de brazo que acompaña la mirada con un leve
 * retardo y se opera con clic. Usa los mismos botones 3D que el panel del Meta Quest.
 */
export function PanelSimulador() {
  const s = useEscena();
  const g = useRef<THREE.Group>(null);
  const panel = useRef<THREE.Group>(null);
  const iniciado = useRef(false);

  // Siempre legible: se dibuja por encima de la escena aunque haya un objeto más cerca que el panel.
  useLayoutEffect(() => {
    g.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m) return;
      m.depthTest = false;
      m.depthWrite = false;
      o.renderOrder = 'text' in o ? 1002 : o.userData.fondo ? 1000 : 1001;
    });
  });

  useFrame(({ camera }, dt) => {
    const o = g.current;
    if (!o) return;
    o.position.copy(camera.position);
    if (!iniciado.current) { o.quaternion.copy(camera.quaternion); iniciado.current = true; }
    else o.quaternion.slerp(camera.quaternion, 1 - Math.exp(-dt * 7));
    // En pantallas angostas (celular vertical) el panel se achica para entrar completo y sube para no tapar el joystick.
    const c = camera as THREE.PerspectiveCamera;
    const anchoVisible = 2 * 0.75 * Math.tan(THREE.MathUtils.degToRad(c.fov / 2)) * c.aspect;
    const e = Math.min(0.5, (anchoVisible * 0.92) / 0.9);
    panel.current?.scale.setScalar(e);
    if (panel.current) panel.current.position.y = c.aspect < 1 ? -0.02 : -0.235;
  });

  const A = 0.4, C = 0.262, ar = s.simAR;
  return (
    <>
      {ar && s.estado === 'propuesta' && <AnclaAR />}
      <group ref={g}>
        <group ref={panel} position={[0, -0.235, -0.75]} rotation={[-0.3, 0, 0]} scale={0.5}>
          <mesh position={[0, 0, -0.012]} userData={{ fondo: true }}>
            <boxGeometry args={[0.9, 0.66, 0.01]} />
            <meshBasicMaterial color={P.oscuro} transparent opacity={0.78} toneMapped={false} />
          </mesh>
          <Text font={FUENTE_EXTRA} fontSize={0.024} color="#fff" anchorX="center" position={[0, 0.285, 0.002]}>PANEL ESPACIAL · {propuestaConfig.hud.lugar}</Text>
          {/* 1 · Estado */}
          <Boton x={-0.205} y={0.2} w={A} texto="Estado Actual" activo={s.estado === 'actual'} color={P.alerta} onClick={() => s.setEstado('actual')} />
          <Boton x={0.205} y={0.2} w={A} texto="Propuesta Remodelada" activo={s.estado === 'propuesta'} onClick={() => s.setEstado('propuesta')} />
          {/* 2 · VR completo / passthrough simulado */}
          <Boton x={-0.205} y={0.085} w={A} texto="Modo VR 3D" activo={!ar} onClick={() => s.setSimAR(false)} />
          <Boton x={0.205} y={0.085} w={A} texto="Simulación Passthrough AR" activo={ar} onClick={() => s.setSimAR(true)} />
          {/* 3 · Iluminación */}
          <Boton x={-0.274} y={-0.03} w={C} texto={s.horario === 'dia' ? 'Día · Sol' : 'Día · Nublado'} activo={s.horario === 'dia' || s.horario === 'nublado'} onClick={() => s.setHorario(s.horario === 'nublado' ? 'dia' : s.horario === 'dia' ? 'nublado' : propuestaConfig.escena.horarioInicial)} />
          <Boton x={0} y={-0.03} w={C} texto="Hora Dorada" activo={s.horario === 'dorada'} onClick={() => s.setHorario('dorada')} />
          <Boton x={0.274} y={-0.03} w={C} texto="Noche" activo={s.horario === 'noche'} onClick={() => s.setHorario('noche')} />
          {/* 4 · Saltos rápidos */}
          <Text font={FUENTE_BOLD} fontSize={0.02} color="#9fb3c8" anchorX="left" anchorY="middle" position={[-0.405, -0.145, 0.002]}>Saltar a:</Text>
          <Boton x={-0.085} y={-0.145} w={0.32} texto="Parada Educativa" activo={s.waypoint?.id === 'refugio'} onClick={() => s.irAWaypoint('refugio')} />
          <Boton x={0.245} y={-0.145} w={0.32} texto="Ascensor Urbano 2" activo={s.waypoint?.id === 'ascensor'} onClick={() => s.irAWaypoint('ascensor')} />
          <Text font={FUENTE_BOLD} fontSize={0.014} color="#9fb3c8" anchorX="center" position={[0, -0.265, 0.002]}>
            Clic en un botón · Arrastrá para mirar · WASD / flechas para caminar
          </Text>
        </group>
      </group>
    </>
  );
}
