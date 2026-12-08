import * as THREE from 'three';
import { propuestaConfig } from '../../config/propuestaConfig';
import { yawHacia } from '../navegacion/waypoints';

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

/** «Alinear aquí»: quien está parado en la parada real, mirando hacia el Ascensor, queda en el punto de vista de la parada. */
export function alinearAqui() {
  const w = propuestaConfig.waypoints.find((x) => x.id === 'refugio');
  if (!w) return;
  const p = new THREE.Vector3(...w.posicion);
  ubicar(p.x, p.z, yawHacia(p, new THREE.Vector3(...w.objetivo)));
}

/** Gira el modelo alrededor de quien usa el casco (grados, + antihorario visto desde arriba). */
export function girarModelo(grados: number) {
  if (!origen || !cabeza) return;
  origen.updateMatrixWorld();
  const h = cabeza.getWorldPosition(new THREE.Vector3());
  const yawMundo = origen.rotation.y + yawLocal(cabeza.quaternion);
  ubicar(h.x, h.z, yawMundo - THREE.MathUtils.degToRad(grados));
}
