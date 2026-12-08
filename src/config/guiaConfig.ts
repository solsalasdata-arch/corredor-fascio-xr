/**
 * GUÍA 3D — personaje que recibe al visitante en la parada del Ascensor Urbano 2.
 *
 * Hoy es un avatar GENÉRICO y estilizado (geometría propia, sin modelos de terceros),
 * pensado como representación ilustrativa de campaña, nunca como imagen fotorrealista.
 * Cuando la campaña entregue fotos de referencia autorizadas se ajustan `aspecto`
 * (pelo, piel, ropa, anteojos) para que se parezca al candidato manteniendo el estilo.
 *
 * Para ocultarlo: `activo: false`, o agregar `?guia=0` a la URL (`?guia=saluda` lo deja saludando, para capturas).
 */
export const guiaConfig = {
  activo: true,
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
  aspecto: {
    altura: 1.78,
    piel: '#c99a7c',
    pelo: '#3a2f2a',
    camisa: '#f4f7fb',
    pantalon: '#1d2a44',
    zapatos: '#2a2522',
    /** Distintivo en el pecho (color de campaña). */
    distintivo: '#D62828',
    anteojos: false,
  },
} as const;
