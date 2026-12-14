import * as THREE from 'three';
import { LAMADRID } from '../../config/trazado';
import { REFUGIOS_EXISTENTES, Z_REFUGIO_EXISTENTE } from '../estados/EstadoActual';

/**
 * Alineación de la realidad mixta con la calle real.
 *
 * En passthrough el casco no sabe dónde está la parada real: el modelo se ubica respecto del punto donde
 * arrancó la sesión. Estas funciones mueven el origen XR (el grupo que contiene la cámara) para que la
 * cabeza de quien usa el casco coincida con el punto de vista de la parada, o para girar el modelo
 * alrededor de esa persona hasta que el cordón virtual calce con el real.
 */
let origen: THREE.Object3D | null = null;
let cabeza: THREE.Object3D | null = null;

export function registrarOrigenXR(o: THREE.Object3D | null, camara: THREE.Object3D | null) {
  origen = o;
  cabeza = camara;
}

const yawLocal = (q: THREE.Quaternion) => new THREE.Euler().setFromQuaternion(q, 'YXZ').y;

/** Ubica el origen para que la cabeza (en coordenadas locales hx, hz y giro yh) quede en el mundo en (x, z) mirando a `giro`. */
function ubicar(x: number, z: number, giro: number) {
  if (!origen || !cabeza) return;
  const theta = giro - yawLocal(cabeza.quaternion);
  const local = new THREE.Vector3(cabeza.position.x, 0, cabeza.position.z).applyAxisAngle(new THREE.Object3D().up, theta);
  origen.rotation.set(0, theta, 0);
  origen.position.x = x - local.x;
  origen.position.z = z - local.z;
}

/**
 * Punto de alineación: un lugar que se reconoce en la calle real y en el modelo. Es el centro del refugio
 * existente antes de Lamadrid (el que la propuesta reemplaza), mirando por la vereda hacia Lamadrid y el Ascensor.
 */
export const PUNTO_ALINEACION = {
  x: REFUGIOS_EXISTENTES[0],
  z: Z_REFUGIO_EXISTENTE,
  // giro (rad, convención de three: 0 mira a -z) hacia -x si Lamadrid queda al oeste de la parada
  giro: LAMADRID.x < REFUGIOS_EXISTENTES[0] ? Math.PI / 2 : -Math.PI / 2,
} as const;

/** «Alinear aquí»: quien está parada en el centro del refugio real, mirando hacia el Ascensor, queda en ese mismo punto del modelo. */
export function alinearAqui() {
  ubicar(PUNTO_ALINEACION.x, PUNTO_ALINEACION.z, PUNTO_ALINEACION.giro);
}

/** Gira el modelo alrededor de quien usa el casco (grados, + antihorario visto desde arriba). */
export function girarModelo(grados: number) {
  if (!origen || !cabeza) return;
  origen.updateMatrixWorld();
  const h = cabeza.getWorldPosition(new THREE.Vector3());
  const yawMundo = origen.rotation.y + yawLocal(cabeza.quaternion);
  ubicar(h.x, h.z, yawMundo - THREE.MathUtils.degToRad(grados));
}
