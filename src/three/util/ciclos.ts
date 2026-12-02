import { suave } from './geometria';
import { MEDIO_LARGO, T } from '../../config/trazado';

/** Ciclo de un colectivo que llega a la parada, se detiene y sigue. */
export const CICLO_BUS = { llegada: 12, parada: 8, salida: 12, espera: 4 } as const;
export const DURACION_CICLO = CICLO_BUS.llegada + CICLO_BUS.parada + CICLO_BUS.salida + CICLO_BUS.espera;
/** Centro del colectivo detenido (puerta delantera alineada con el refugio). */
export const X_DETENIDO = T.paradaX - 2.8;

export type FaseBus = 'llegando' | 'detenido' | 'saliendo' | 'fuera';

export function cicloColectivo(t: number, desfase = 0): { x: number; fase: FaseBus; restante: number } {
  const c = CICLO_BUS;
  const u = (((t + desfase) % DURACION_CICLO) + DURACION_CICLO) % DURACION_CICLO;
  const inicio = -MEDIO_LARGO - 10, fin = MEDIO_LARGO + 10;
  if (u < c.llegada) {
    const k = u / c.llegada;
    const e = 1 - Math.pow(1 - k, 2.2);
    return { x: inicio + (X_DETENIDO - inicio) * e, fase: 'llegando', restante: c.llegada - u };
  }
  if (u < c.llegada + c.parada) return { x: X_DETENIDO, fase: 'detenido', restante: 0 };
  if (u < c.llegada + c.parada + c.salida) {
    const k = (u - c.llegada - c.parada) / c.salida;
    const e = Math.pow(k, 2.2) * 0.85 + suave(k) * 0.15;
    return { x: X_DETENIDO + (fin - X_DETENIDO) * e, fase: 'saliendo', restante: DURACION_CICLO - u + c.llegada };
  }
  return { x: fin + 50, fase: 'fuera', restante: DURACION_CICLO - u + c.llegada };
}
