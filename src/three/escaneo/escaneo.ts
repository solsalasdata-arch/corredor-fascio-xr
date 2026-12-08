import { propuestaConfig } from '../../config/propuestaConfig';

export type TramoEscaneo = (typeof propuestaConfig.escaneo.tramos)[number];

/** Tramos de escaneo a mostrar: los de la configuración, o uno pasado por URL (`?escaneo=/splats/x.spz`) para probar. */
export function tramosEscaneo(): TramoEscaneo[] {
  const q = new URLSearchParams(window.location.search);
  const url = q.get('escaneo');
  // solo rutas del propio sitio (evita cargar archivos de terceros desde un enlace)
  if (url && rutaLocal(url)) {
    // calibración rápida desde la URL: &pos=x,y,z &rot=gx,gy,gz (grados) &esc=1
    // Por defecto 180° en X: los escaneos (Scaniverse/Polycam) vienen con el eje Y hacia abajo
    return [{ archivo: url, posicion: tripla(q.get('pos'), [0, 0, 0]), rotacion: tripla(q.get('rot'), [180, 0, 0]), escala: Number(q.get('esc')) || 1 }];
  }
  return propuestaConfig.escaneo.tramos;
}
export const hayEscaneo = () => tramosEscaneo().length > 0;

/**
 * Resuelve la ruta de un escaneo contra la base de la app (la demo vive en /corredor-fascio-xr/):
 * `/splats/x.spz` y `splats/x.spz` quedan bajo la base. Devuelve null si apunta fuera del sitio.
 */
export function rutaLocal(archivo: string): string | null {
  try {
    const base = new URL(import.meta.env.BASE_URL, window.location.href);
    // una ruta absoluta que ya incluye la base (p. ej. /corredor-fascio-xr/splats/x.spz) se respeta tal cual
    const abs = /^\/(?![/\\])/.test(archivo) ? new URL(archivo, base) : null;
    const u = abs && abs.pathname.startsWith(base.pathname) ? abs : new URL(archivo.replace(/^[/\\]+/, ''), base);
    return u.origin === window.location.origin ? u.href : null;
  } catch {
    return null;
  }
}

function tripla(v: string | null, def: [number, number, number]): [number, number, number] {
  const n = (v ?? '').split(',').map(Number);
  return n.length === 3 && n.every(Number.isFinite) ? [n[0], n[1], n[2]] : def;
}
