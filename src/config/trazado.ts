/**
 * TRAZADO — Parámetros geométricos del tramo de Av. Fascio (en metros).
 * Modificar estos valores reconstruye la calle, veredas y carriles.
 *
 * Eje X: a lo largo de la avenida.  Eje Z: transversal.
 * Z > 0 = mano de la parada (vereda "sur" del modelo).
 */
export const TRAZADO = {
  /** Largo total del tramo modelado. */
  largoTramo: 220,
  /** Medio ancho de la calzada existente (de cordón a cordón = 2 × valor). */
  medioAnchoCalzada: 9,
  /** Ancho de cada carril de circulación. */
  anchoCarril: 3.3,
  /** Línea de fachadas (distancia al eje). */
  lineaFachada: 11.5,
  /** Cordón de la vereda de la parada en la PROPUESTA (vereda ensanchada). */
  cordonPropuesta: 6.6,
  /** Altura de cordón. */
  alturaCordon: 0.15,
  /** Calle transversal (esquina con rampas). */
  calleTransversal: { x: 34, ancho: 10, veredas: 2.5 },
  /** Profundidad de las manzanas edificadas. */
  profundidadManzana: 14,
  /** Altura de ojos del peatón. */
  alturaOjos: 1.65,
  /** Centro de la parada sobre el eje X. */
  paradaX: 0,
} as const;

export const T = TRAZADO;
/** Extremo del tramo (± en X). */
export const MEDIO_LARGO = TRAZADO.largoTramo / 2;
/** Borde de la manzana oeste respecto de la calle transversal. */
export const ESQUINA_OESTE = TRAZADO.calleTransversal.x - TRAZADO.calleTransversal.ancho / 2;
export const ESQUINA_ESTE = TRAZADO.calleTransversal.x + TRAZADO.calleTransversal.ancho / 2;
/** Centro del carril exterior (carril de colectivos) de la mano de la parada. */
export const Z_CARRIL_BUS = TRAZADO.cordonPropuesta - TRAZADO.anchoCarril / 2 - 0.1;
