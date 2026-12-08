import { propuestaConfig } from '../../config/propuestaConfig';

export type TramoEscaneo = (typeof propuestaConfig.escaneo.tramos)[number];

/** Tramos de escaneo a mostrar: los de la configuración, o uno pasado por URL (`?escaneo=/splats/x.spz`) para probar. */
export function tramosEscaneo(): TramoEscaneo[] {
  const q = new URLSearchParams(window.location.search);
  const url = q.get('escaneo');
  // solo rutas del propio sitio (evita cargar archivos de terceros desde un enlace)
  if (url && url.startsWith('/') && !url.startsWith('//')) {
    // calibración rápida desde la URL: &pos=x,y,z &rot=gx,gy,gz (grados) &esc=1
    // Por defecto 180° en X: los escaneos (Scaniverse/Polycam) vienen con el eje Y hacia abajo
    return [{ archivo: url, posicion: tripla(q.get('pos'), [0, 0, 0]), rotacion: tripla(q.get('rot'), [180, 0, 0]), escala: Number(q.get('esc')) || 1 }];
  }
  return propuestaConfig.escaneo.tramos;
}
export const hayEscaneo = () => tramosEscaneo().length > 0;

function tripla(v: string | null, def: [number, number, number]): [number, number, number] {
  const n = (v ?? '').split(',').map(Number);
  return n.length === 3 && n.every(Number.isFinite) ? [n[0], n[1], n[2]] : def;
}
