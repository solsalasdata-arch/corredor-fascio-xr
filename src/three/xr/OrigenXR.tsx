import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { XROrigin, useXR, useXRControllerLocomotion } from '@react-three/xr';
import { propuestaConfig } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { useEscena } from '../../store/useEscena';
import { alturaPiso, waypointPendiente, waypointPorId, yawHacia } from '../navegacion/waypoints';
import type { Waypoint } from '../../config/propuestaConfig';
import { PanelVR } from './PanelVR';
import { registrarOrigenXR } from './ajusteAR';

/**
 * Origen del jugador en VR (Meta Quest): joystick para caminar, giro por pasos y saltos a waypoints.
 * En realidad mixta la persona camina de verdad: sin joystick ni saltos, que despegarían el modelo de la calle real.
 */
export function OrigenXR() {
  const ref = useRef<THREE.Group>(null);
  const session = useXR((s) => s.session);
  const modo = useXR((s) => s.mode);
  const setEnXR = useEscena((s) => s.setEnXR);
  const wp = useEscena((s) => s.waypoint);
  const enXR = !!session;
  // Modo Render (capturas limpias): sin el menú flotante.
  const modoRender = useEscena((s) => s.modoRender);
  const ar = enXR && modo === 'immersive-ar';
  const tour = useRef({ t: 0, ultimoWp: 0, ultimoEstado: 0, idx: 0 });
  const camaraXR = useThree((s) => s.gl.xr.getCamera());

  useXRControllerLocomotion(ref, ar ? false : { speed: 1.8 }, ar ? false : { type: 'snap', degrees: 30 });

  useEffect(() => {
    registrarOrigenXR(ref.current, camaraXR);
    return () => registrarOrigenXR(null, null);
  }, [camaraXR]);

  const colocar = (w: Waypoint) => {
    const g = ref.current;
    if (!g) return;
    const lim = T.lineaFachada - 0.35;
    const p = new THREE.Vector3(w.posicion[0], 0, Math.max(-lim, Math.min(lim, w.posicion[2])));
    // El waypoint "corredor" es una vista aérea: en VR se baja al nivel de la calle.
    p.y = alturaPiso(p.x, p.z, useEscena.getState().estado);
    g.position.copy(p);
    g.rotation.set(0, yawHacia(p, new THREE.Vector3(...w.objetivo)), 0);
  };

  useEffect(() => {
    setEnXR(enXR, modo === 'immersive-ar');
    // En realidad mixta siempre se arranca en la parada (los otros puntos de vista son aéreos o lejanos).
    const w = waypointPendiente();
    if (enXR) colocar(ar ? waypointPorId('refugio') : w ?? waypointPorId('refugio'));
  }, [enXR, modo]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!enXR) return;
    const w = waypointPendiente();
    if (w && !ar) colocar(w);
  }, [wp, enXR]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const g = ref.current;
    if (!enXR || !g) return;
    const st = useEscena.getState();
    g.position.y = alturaPiso(g.position.x, g.position.z, st.estado);
    if (st.modoNav !== 'recorrido' || ar) return;
    const cfg = propuestaConfig.recorridoAutomatico;
    const r = tour.current;
    r.t += dt;
    if (r.t - r.ultimoEstado > cfg.segundosPorEstado) { r.ultimoEstado = r.t; st.alternarEstado(); }
    if (r.t - r.ultimoWp > cfg.segundosPorWaypointVR) {
      r.ultimoWp = r.t;
      r.idx = (r.idx + 1) % propuestaConfig.waypoints.length;
      colocar(propuestaConfig.waypoints[r.idx]);
    }
  });

  return (
    <XROrigin ref={ref}>
      {enXR && !modoRender && <PanelVR />}
    </XROrigin>
  );
}
