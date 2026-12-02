import { suave } from './geometria';
import { MEDIO_LARGO, T } from '../../config/trazado';

/** Ciclo de un colectivo que llega a la parada, se detiene y sigue (sentido Este → Oeste). */
export const CICLO_BUS = { llegada: 12, parada: 8, salida: 12, espera: 4 } as const;
export const DURACION_CICLO = CICLO_BUS.llegada + CICLO_BUS.parada + CICLO_BUS.salida + CICLO_BUS.espera;
/** Centro del colectivo detenido (mirando al Oeste, puerta delantera frente al punto de ascenso del refugio). */
export const X_DETENIDO = T.paradaX + 6.5;
export const X_DETENIDO_SECUNDARIA = T.paradaSecundariaX + 6.5;

export type FaseBus = 'llegando' | 'detenido' | 'saliendo' | 'fuera';

export function cicloColectivo(t: number, desfase = 0, xDetenido: number = X_DETENIDO): { x: number; fase: FaseBus; restante: number } {
  const c = CICLO_BUS;
  const u = (((t + desfase) % DURACION_CICLO) + DURACION_CICLO) % DURACION_CICLO;
  const inicio = MEDIO_LARGO + 10, fin = -MEDIO_LARGO - 10;
  if (u < c.llegada) {
    const e = 1 - Math.pow(1 - u / c.llegada, 2.2);
    return { x: inicio + (xDetenido - inicio) * e, fase: 'llegando', restante: c.llegada - u };
  }
  if (u < c.llegada + c.parada) return { x: xDetenido, fase: 'detenido', restante: 0 };
  if (u < c.llegada + c.parada + c.salida) {
    const k = (u - c.llegada - c.parada) / c.salida;
    const e = Math.pow(k, 2.2) * 0.85 + suave(k) * 0.15;
    return { x: xDetenido + (fin - xDetenido) * e, fase: 'saliendo', restante: DURACION_CICLO - u + c.llegada };
  }
  return { x: fin - 50, fase: 'fuera', restante: DURACION_CICLO - u + c.llegada };
}
