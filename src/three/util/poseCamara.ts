let pose = { x: 0, z: 0, dx: 0, dz: -1 };
const suscriptores = new Set<() => void>();

export const leerPoseCamara = () => pose;

export function suscribirPoseCamara(avisar: () => void) {
  suscriptores.add(avisar);
  return () => { suscriptores.delete(avisar); };
}

export function publicarPoseCamara(x: number, z: number, dx: number, dz: number) {
  if (x === pose.x && z === pose.z && dx === pose.dx && dz === pose.dz) return;
  pose = { x, z, dx, dz };
  suscriptores.forEach((avisar) => avisar());
}
