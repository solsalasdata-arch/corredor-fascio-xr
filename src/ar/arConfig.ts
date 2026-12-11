import manifiesto from './manifiesto.json';

/**
 * AR EN EL CELULAR — parámetros de la maqueta que se apoya sobre una superficie (mesa, banco, vereda).
 * Tras cambiar estos parámetros o el manifiesto, ejecutá `npm run exportar-ar` (usa el puerto local 5199).
 */
export const arConfig = {
  /**
   * Recorte en planta (metros del modelo, ver `src/config/trazado.ts`): de la parada de apoyo (X −80)
   * pasando por Gral. Lamadrid y el Ascensor Urbano 2 hasta la parada principal (X 0) y media cuadra más.
   * Z: de la barranca norte a las fachadas sur.
   */
  recorte: {
    x: [manifiesto.recorte.x[0], manifiesto.recorte.x[1]],
    z: [manifiesto.recorte.z[0], manifiesto.recorte.z[1]],
  },
  /** Escala de la maqueta: 1:200 → 140 m de avenida ≈ 70 cm sobre la mesa. En el celular se puede agrandar con dos dedos. */
  escala: manifiesto.escala,
  /** Lado máximo de las texturas exportadas (px). */
  texturaMaxPx: 512,
  /** Segundo del ciclo del colectivo en el que se congela la maqueta (colectivo detenido en la parada principal). */
  instanteColectivo: 15,
  /** Espera antes de exportar, para que terminen fuentes, texturas y animaciones de aparición. */
  esperaCargaMs: 5000,
} as const;
