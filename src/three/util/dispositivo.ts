/** Celular o tablet: pantalla táctil sin puntero fino. Se usa para aligerar el render en GPUs móviles. */
export const esMovil =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse) and (hover: none)').matches;
