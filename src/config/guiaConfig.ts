/**
 * GUÍA 3D — personaje que recibe al visitante en la parada del Ascensor Urbano 2.
 *
 * Hoy es un avatar GENÉRICO y estilizado (geometría propia, sin modelos de terceros),
 * pensado como representación ilustrativa de campaña, nunca como imagen fotorrealista.
 * Cuando la campaña entregue fotos de referencia autorizadas se ajustan `aspecto`
 * (pelo, piel, ropa, anteojos) para que se parezca al candidato manteniendo el estilo.
 *
 * Hoy está APAGADO por defecto (la app se presenta como propuesta de Sol Brenda Salas). Para verlo: `?guia=1`
 * en la URL, o `activo: true`. `?guia=0` lo oculta siempre (`?guia=saluda` lo deja saludando y `?guia=retrato` pone la cámara frente a la cara, para capturas).
 */
export const guiaConfig = {
  activo: false,
  /** Nombre que flota sobre el personaje. */
  nombre: 'Adriano Morone',
  /** Segunda línea del cartel (aclara que es una representación). */
  rol: 'Representación ilustrativa · Campaña',
  /** Globo que aparece al tocarlo (texto a confirmar por la campaña). */
  saludo: '¡Hola! Bienvenido a la nueva parada de Av. Fascio, frente al Ascensor Urbano. Tocá los puntos azules para conocer cada mejora.',
  /** Pie del globo. */
  pie: '(tocar para cerrar)',
  /** Ubicación en metros (X a lo largo de la avenida, Z negativo = vereda norte). La altura se calcula sola. */
  posicion: { x: 5.2, z: -9.6 },
  /** Punto hacia el que mira el cuerpo cuando está quieto (la cabeza sigue a la cámara). */
  mirarHacia: { x: 14, z: -7 },
  /** Cada cuántos segundos saluda con la mano por su cuenta. */
  saludarCada: 9,
  /** Rasgos tomados de las fotos de campaña (estilizados, no fotorrealistas). */
  aspecto: {
    altura: 1.86,
    piel: '#d8a98b',
    pelo: '#3a281d',
    /** Barba corta de pocos días. */
    barba: '#5a4334',
    ojos: '#7fb0d6',
    remera: '#86a2cf',
    jean: '#2c4670',
    zapatillas: '#27304a',
    suela: '#ecebe6',
    /** Pulsera de hilo rojo (muñeca derecha) y reloj negro (izquierda). */
    pulsera: '#c62a2a',
    reloj: '#1b1b1d',
    anteojos: false,
  },
} as const;
