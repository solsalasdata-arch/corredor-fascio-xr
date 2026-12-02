import * as THREE from 'three';
import { propuestaConfig, type Waypoint } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { useEscena, type Estado } from '../../store/useEscena';

/** Último pedido de waypoint ya aplicado (evita re-aplicar al cambiar de modo). */
let consumido = 0;

export function waypointPendiente(): Waypoint | null {
  const w = useEscena.getState().waypoint;
  if (!w || w.n === consumido) return null;
  consumido = w.n;
  return propuestaConfig.waypoints.find((x) => x.id === w.id) ?? null;
}

export const waypointPorId = (id: string) => propuestaConfig.waypoints.find((x) => x.id === id)!;

/** Yaw (rotación Y) para mirar desde `desde` hacia `hacia`. */
export function yawHacia(desde: THREE.Vector3Like, hacia: THREE.Vector3Like) {
  return Math.atan2(-(hacia.x - desde.x), -(hacia.z - desde.z));
}

/** Altura del piso en (x,z): vereda o calzada según el estado. */
export function alturaPiso(x: number, z: number, estado: Estado) {
  void x;
  const cordonSur = estado === 'actual' ? T.medioAnchoCalzada : T.cordonPropuesta;
  if (z > cordonSur || z < -T.medioAnchoCalzada) return T.alturaCordon;
  return 0;
}

export const VISTA_INICIAL = { pos: new THREE.Vector3(-18, 9.5, -7.5), objetivo: new THREE.Vector3(-1, 1.2, 7.5) };
