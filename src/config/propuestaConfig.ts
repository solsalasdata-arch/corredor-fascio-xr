/**
 * ============================================================================
 *  PROPUESTA CONFIG — Archivo central de configuración
 *  Esqueleto Paramétrico de Remodelación Urbana · Corredor Av. Fascio
 *  San Salvador de Jujuy
 * ============================================================================
 *
 *  Este es el ÚNICO archivo que hace falta tocar para ajustar la propuesta:
 *
 *   1. `candidato`, `eslogan`, `autor`  → textos de la cabecera y créditos.
 *   2. `paletaCampana`                  → colores de campaña (UI + acentos 3D).
 *   3. `modulosPropuesta`               → encender/apagar cada mejora 3D (true/false).
 *   4. `beneficios`                     → textos de las tarjetas (hotspots) de cada mejora.
 *   5. `problemasEstadoActual`          → hotspots que explican la situación actual.
 *   6. `waypoints`                      → los 4 puntos de vista rápidos.
 *   7. `lineasColectivo`                → contenido de la pantalla de arribos.
 *   8. `recorridoAutomatico`            → tiempos del "Modo Stand / Carpa".
 *
 *  Las medidas físicas de la calle (anchos de vereda, carriles, etc.) están en
 *  `src/config/trazado.ts`.
 *
 *  Coordenadas 3D (metros): X = a lo largo de Av. Fascio, Y = altura,
 *  Z = transversal (Z positivo = vereda sur, de las paradas; Z negativo = balcón norte).
 * ============================================================================
 */

export type Vec3 = [number, number, number];

/** Claves de los módulos 3D de la propuesta. */
export interface ModulosPropuesta {
  /** Parada inteligente: acero + vidrio laminado, banco ergonómico, LED cálido. */
  refugioInteligenteLED: boolean;
  /** Tótem/pantalla LED con tiempos de arribo en tiempo real y mapa de recorridos. */
  pantallaArribosTiempoReal: boolean;
  /** Columna de seguridad: domo 360°, botón de emergencia e intercomunicador. */
  totemSeguridad24hs: boolean;
  /** Paneles solares en el techo del refugio y puertos de carga USB en el banco. */
  panelesSolaresYUsb: boolean;
  /** Carril / dársena exclusiva demarcada para colectivos. */
  darsenaExclusivaColectivos: boolean;
  /** Baldosas podotáctiles, rampas en esquina y cruce peatonal acortado. */
  accesibilidadUniversal: boolean;
  /** Vereda ensanchada con solado nuevo y arbolado (lapachos y especies nativas). */
  arboladoYVeredasNuevas: boolean;
}

export type ClaveModulo = keyof ModulosPropuesta;

export interface Beneficio {
  id: string;
  /** Módulos de los que depende: el hotspot se muestra si al menos uno está activo (vacío = siempre). */
  modulos: ClaveModulo[];
  titulo: string;
  /** Frase corta: qué gana el vecino. */
  beneficio: string;
  /** Detalles técnicos/explicativos (viñetas). */
  detalles: string[];
  /** Posición del hotspot en la escena 3D. */
  posicion: Vec3;
}

export interface Problema {
  id: string;
  titulo: string;
  descripcion: string;
  posicion: Vec3;
}

export interface Waypoint {
  id: string;
  titulo: string;
  /** Nombre corto para el dock inferior del HUD. */
  corto: string;
  /** Posición de cámara (en modo peatón se usa X/Z y altura de ojos). */
  posicion: Vec3;
  /** Punto al que mira la cámara. */
  objetivo: Vec3;
  /** Modo de navegación al que se pasa si se elige desde el Modo Stand. */
  modoSugerido: 'peaton' | 'orbital';
}

export interface LineaColectivo {
  /** Número de línea o sigla corta (ej. '9', 'ASC'). */
  linea: string;
  /** Empresa / nombre comercial (ej. 'Santa Ana'). */
  empresa: string;
  destino: string;
  /** Minutos iniciales del arribo simulado. `null` = sin cuenta regresiva. */
  minutos: number | null;
  /** Texto adicional que se muestra junto al tiempo (ej. 'Unidad accesible'). */
  nota?: string;
  /** Texto fijo en lugar del tiempo (para conexiones peatonales). */
  textoFijo?: string;
  /** Muestra el indicador "FRECUENCIA ESCOLAR" en la fila. */
  frecuenciaEscolar?: boolean;
  color: string;
}

export const propuestaConfig = {
  // ─────────────────────────── 1. TEXTOS ───────────────────────────
  /**
   * Encabezado institucional / de campaña (cabecera de la pantalla, pantalla de carga y panel VR).
   * Cambiar acá para adaptar la presentación (campaña, organismo, etc.).
   */
  encabezado: {
    titulo: 'Sol Brenda Salas',
    subtitulo: 'Transporte Educativo y Remodelación Urbana',
    detalle: 'Av. Fascio entre Senador Pérez y Balcarce · Nodo Intermodal Ascensor Urbano 2 (Gral. Lamadrid) · San Salvador de Jujuy',
  },
  /**
   * Barra superior del HUD (título editorial discreto).
   * `metricas` son las cifras clave de la propuesta que se muestran con acento rojo.
   */
  hud: {
    titulo: 'Corredor Av. Fascio',
    lugar: 'Nodo Ascensor Urbano 2',
    firma: 'Propuesta de Sol Brenda Salas',
    metricas: [
      { valor: '18.0 m', texto: 'dársena exclusiva' },
      { valor: '10 m', texto: 'al Ascensor Urbano' },
    ],
  },
  nombreProponente: 'Sol Brenda Salas',
  eslogan: 'Transporte Educativo y Remodelación Urbana',
  autor: 'Lic. Sol Brenda Salas',
  tituloProyecto: 'Esqueleto Paramétrico de Remodelación Urbana',
  ubicacion: 'Av. Gdor. José María Fascio entre Av. Senador Pérez y Balcarce · Nodo Intermodal Ascensor Urbano 2 (Gral. Lamadrid) · San Salvador de Jujuy',
  /** Nombres de calles (carteles nomencladores de la esquina). */
  calles: { avenida: 'AV. GDOR. J. M. FASCIO', transversal: 'GRAL. LAMADRID' },
  /** Cartel de la torre del ascensor (referencia de conectividad multimodal). */
  nombreAscensor: 'ASCENSOR URBANO',
  etiquetaEstadoActual: 'ESTADO ACTUAL',
  etiquetaPropuesta: 'PROPUESTA REMODELADA (SOL BRENDA SALAS)',
  etiquetaComparador: 'COMPARAR',
  /** Texto que aparece en el refugio y en la pantalla. */
  nombreParada: 'Nodo de Transporte Educativo · Fascio y Lamadrid',

  // ─────────────────────── 2. PALETA DE CAMPAÑA ───────────────────────
  // Valores de ejemplo: reemplazar por los colores oficiales de la campaña.
  paletaCampana: {
    // Paleta de la propuesta.
    primario: '#008FD5', // azul principal: HUD, botones activos, señalética
    secundario: '#D62828', // rojo acento: etiquetas de propuesta e indicadores clave
    acento: '#0B2545', // azul marino profundo: fondos del HUD y de paneles 3D
    oscuro: '#0B2545',
    claro: '#FFFFFF', // blanco puro sobre fondos oscuros
    alerta: '#D62828', // rojo de emergencia / problemas
    profundo: '#0066B3', // azul profundo de apoyo
    telegrafo: '#12B5A6', // turquesa: solo en la pantalla de arribos (frecuencia escolar)
  },

  // ─────────────────── 3. MÓDULOS 3D (true = visible) ───────────────────
  modulosPropuesta: {
    refugioInteligenteLED: true,
    pantallaArribosTiempoReal: true,
    // Sacado a pedido de la arquitecta (14-dic-2026); el módulo sigue disponible.
    totemSeguridad24hs: false,
    panelesSolaresYUsb: true,
    darsenaExclusivaColectivos: true,
    accesibilidadUniversal: true,
    arboladoYVeredasNuevas: true,
  } satisfies ModulosPropuesta as ModulosPropuesta,

  /** Muestra en la interfaz un panel para prender/apagar módulos en vivo. */
  permitirEditarModulosEnVivo: true,

  // ───────────── 4. HOTSPOTS DE LA PROPUESTA (foco técnico-educativo) ─────────────
  // Se numeran en este orden. `modulos`: se muestran si alguno de esos módulos está activo.
  beneficios: [
    {
      id: 'refugio-darsena',
      modulos: ['refugioInteligenteLED', 'darsenaExclusivaColectivos'],
      titulo: 'Refugio y Dársena',
      beneficio: 'Dársena exclusiva de 18 m con borde accesible para ascenso/descenso seguro de estudiantes en horario pico.',
      detalles: [
        'Refugio modular de acero galvanizado y vidrio laminado de seguridad.',
        'Banco ergonómico extendido para la espera estudiantil y espacio reservado para silla de ruedas.',
        'Borde de andén demarcado y baldosas podotáctiles amarillas de guía y alerta.',
        'El colectivo se detiene junto al cordón sin bloquear el carril general.',
      ],
      posicion: [6.5, 3.7, -5.6],
    },
    {
      id: 'conectividad',
      modulos: [],
      titulo: 'Conectividad Multimodal',
      beneficio: 'Nodo estratégico Av. Fascio y Lamadrid: integración directa con el Ascensor Urbano y corredor escolar.',
      detalles: [
        'Conexión peatonal con el Ascensor Urbano (calle Lamadrid) a 10 metros.',
        'Esquina con rampas de accesibilidad universal y sendas peatonales demarcadas.',
        'Pantalla de arribos en tiempo real con indicador de frecuencia escolar.',
        'Punto de transbordo entre líneas urbanas y recorridos educativos.',
      ],
      posicion: [-15, 3.4, -12],
    },
    {
      id: 'seguridad',
      modulos: ['totemSeguridad24hs'],
      titulo: 'Seguridad e Iluminación',
      beneficio: 'Tótem de seguridad 24 hs con cámara 360°, botón de emergencia conectado y cobertura lumínica LED.',
      detalles: [
        'Domo de cámaras 360° conectado al centro de monitoreo.',
        'Botón de emergencia con intercomunicador manos libres.',
        'Luminarias LED de alta eficiencia en todo el corredor y en el refugio.',
        'Baliza lumínica de alerta visible a distancia.',
      ],
      posicion: [7, 4.4, -7.3],
    },
    {
      id: 'sustentabilidad',
      modulos: ['panelesSolaresYUsb'],
      titulo: 'Sustentabilidad',
      beneficio: 'Cubierta fotovoltaica autónoma para iluminación nocturna, pantalla de arribos y puertos de carga USB.',
      detalles: [
        'Paneles solares integrados a la cubierta del refugio.',
        'Batería que mantiene la iluminación y la pantalla funcionando de noche.',
        'Puertos de carga USB en el banco.',
        'Menor consumo de red y costo de mantenimiento.',
      ],
      posicion: [-1.5, 3.9, -9.6],
    },
  ] satisfies Beneficio[] as Beneficio[],

  // ───────────── 5. PROBLEMAS DEL ESTADO ACTUAL (hotspots rojos) ─────────────
  problemasEstadoActual: [
    {
      id: 'vereda-angosta',
      titulo: 'Vereda angosta y deteriorada',
      descripcion: 'Baldosas rotas y poco espacio: quienes esperan el colectivo bloquean el paso.',
      posicion: [9, 1.4, -10.3],
    },
    {
      id: 'parada-sin-refugio',
      titulo: 'Parada sin refugio ni información',
      descripcion: 'Un poste y un techito mínimo: sin asiento, sin protección y sin saber cuándo llega el colectivo.',
      posicion: [-1.2, 3.3, -10.2],
    },
    {
      id: 'colectivo-carril-general',
      titulo: 'Colectivo detenido en el carril general',
      descripcion: 'Sin dársena demarcada el colectivo para sobre el carril general: se traba el tránsito y el ascenso no es accesible.',
      posicion: [6.5, 3.9, -4.9],
    },
    {
      id: 'iluminacion-escasa',
      titulo: 'Iluminación escasa',
      descripcion: 'Una sola luminaria de sodio, amarillenta y débil: la parada queda en penumbra de noche.',
      posicion: [12, 6.2, 9.4],
    },
  ] satisfies Problema[] as Problema[],

  // ───────────────────── 6. WAYPOINTS (4 vistas rápidas) ─────────────────────
  waypoints: [
    {
      id: 'ascensor',
      titulo: '1. Conjunto del Ascensor Urbano 2: explanada, tótem, pórtico y torre',
      corto: 'Ascensor Urbano',
      posicion: [-8, 8.5, 8],
      objetivo: [-16, 2, -22],
      modoSugerido: 'orbital',
    },
    {
      id: 'refugio',
      titulo: '2. Parada Inteligente y Dársena (Vereda Norte · Ascensor)',
      corto: 'Nodo Educativo',
      posicion: [11, 1.7, -9.7],
      objetivo: [-4, 1.4, -7.5],
      modoSugerido: 'peaton',
    },
    {
      id: 'corredor',
      titulo: '3. Corredor Senador Pérez – Lamadrid – Balcarce',
      corto: 'Corredor Completo',
      posicion: [-178, 42, -52],
      objetivo: [-15, 0, 3],
      modoSugerido: 'orbital',
    },
    {
      id: 'nodo',
      titulo: '4. Vista Aérea Isométrica del Nodo Intermodal',
      corto: 'Vista Aérea',
      posicion: [30, 44, 44],
      objetivo: [-10, 0, -5],
      modoSugerido: 'orbital',
    },
  ] satisfies Waypoint[] as Waypoint[],

  // ───────────────────── 7. PANTALLA DE ARRIBOS ─────────────────────
  // Líneas y tiempos de ejemplo para la simulación de la pantalla.
  lineasColectivo: [
    { linea: '9', empresa: 'Santa Ana', destino: 'Alto Comedero / Escuelas Técnicas', minutos: 2, nota: 'Unidad accesible', frecuenciaEscolar: true, color: '#E5484D' },
    { linea: '4', empresa: 'Xibi Xibi', destino: 'Centro / B° Los Perales', minutos: 4, frecuenciaEscolar: true, color: '#0A6CC2' },
    { linea: '18', empresa: 'Unión Bus', destino: 'B° Malvinas / Ciudad Cultural', minutos: 6, frecuenciaEscolar: true, color: '#12B5A6' },
    { linea: 'ASC', empresa: 'Conexión Peatonal', destino: 'Ascensor Urbano (Calle Lamadrid)', minutos: null, textoFijo: 'A 10 metros · Conexión directa en Vereda Norte', color: '#F4B400' },
  ] satisfies LineaColectivo[] as LineaColectivo[],

  // ───────────────── 8. RECORRIDO AUTOMÁTICO (Modo Stand / Carpa) ─────────────────
  recorridoAutomatico: {
    /** Duración de una vuelta completa de cámara (segundos). */
    duracionVueltaSeg: 60,
    /** Cada cuántos segundos alterna entre "Antes" y "Después". */
    segundosPorEstado: 8,
    /** En VR: cada cuántos segundos salta al siguiente waypoint. */
    segundosPorWaypointVR: 16,
  },

  // ───────────────────── 9. ESCENA / AMBIENTE ─────────────────────
  escena: {
    /** Horario inicial: 'nublado' (cielo cubierto, como el video de relevamiento), 'dia' (día despejado), 'dorada' (hora dorada), 'tarde' (atardecer) o 'noche'. */
    // Día soleado como en el video de Sol del 14-dic-2026 (antes: 'nublado').
    horarioInicial: 'dia' as 'nublado' | 'dia' | 'dorada' | 'tarde' | 'noche',
    /** Ancho en píxeles del PNG exportado con "Capturar Render PNG". */
    anchoCapturaPx: 3840,
    /** Estado inicial de la comparación. */
    estadoInicial: 'propuesta' as 'actual' | 'propuesta' | 'comparar',
    /** Modo de navegación inicial. */
    modoInicial: 'orbital' as 'peaton' | 'recorrido' | 'orbital',
    /** Calidad de la oclusión ambiental (N8AO). */
    calidadAO: 'medium' as 'performance' | 'low' | 'medium' | 'high' | 'ultra',
    /** Porcentaje de árboles que son lapachos (rosados) en la propuesta. */
    proporcionLapachos: 0.4,
  },
  /**
   * Escaneo fotográfico de la calle real (gaussian splats, archivo .spz / .ply / .sog) hecho caminando
   * la avenida con Scaniverse, SpAItial u otra app. Con un archivo cargado aparece el botón
   * «Calle real»: la calle modelada se reemplaza por el escaneo y la propuesta se monta encima.
   * Para probar otro archivo sin tocar el código: `?view=3d&escaneo=/splats/archivo.spz`.
   */
  escaneo: {
    /**
     * Tramos escaneados (uno por cuadra). Cada uno: archivo dentro de `public/` (ej. '/splats/parada.spz'),
     * ubicación en la escena (m; origen = centro de la parada principal, +X hacia Balcarce), giro en grados
     * (las apps suelen exportar con Y hacia abajo: X = 180 lo endereza) y escala (1 = metros reales).
     */
    tramos: [] as { archivo: string; posicion: [number, number, number]; rotacion: [number, number, number]; escala: number }[],
  },
};

export type PropuestaConfig = typeof propuestaConfig;
