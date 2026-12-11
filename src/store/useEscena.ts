import { create } from 'zustand';
import { propuestaConfig, type ClaveModulo, type ModulosPropuesta } from '../config/propuestaConfig';

export type Estado = 'actual' | 'propuesta' | 'comparar';
export type ModoNav = 'peaton' | 'recorrido' | 'orbital';
export type Horario = 'dia' | 'dorada' | 'tarde' | 'noche';

export interface HotspotActivo {
  tipo: 'beneficio' | 'problema';
  id: string;
}

interface EstadoEscena {
  estado: Estado;
  modoNav: ModoNav;
  horario: Horario;
  vistaTecnica: boolean;
  modulos: ModulosPropuesta;
  hotspot: HotspotActivo | null;
  /** Pedido de salto a waypoint (n cambia en cada pedido para re-disparar). */
  waypoint: { id: string; n: number } | null;
  /** Posición del corte del comparador en pantalla: 0 = borde izquierdo (100% Actual), 1 = borde derecho (100% Propuesta). */
  divisor: number;
  /** Joystick táctil del modo peatón (-1..1). */
  joystick: { x: number; y: number };
  enXR: boolean;
  /** Sesión de realidad mixta (passthrough) activa. */
  enAR: boolean;
  /** Colectivos y autos visibles. */
  vehiculos: boolean;
  /** Modo Render: oculta toda la interfaz y etiquetas para capturas limpias. */
  modoRender: boolean;
  calidadReducida: boolean;
  /** Contador de pedidos de captura PNG. */
  capturaN: number;
  /** Simulador de visor en la computadora: primera persona con marco óptico y panel espacial. */
  simVR: boolean;
  /** Passthrough simulado: la calle actual hace de «mundo real» y la parada nueva se superpone. */
  simAR: boolean;
  navPrevia: ModoNav;
  setSimVR: (v: boolean) => void;
  setSimAR: (v: boolean) => void;
  setEstado: (e: Estado) => void;
  alternarEstado: () => void;
  setModoNav: (m: ModoNav) => void;
  setHorario: (h: Horario) => void;
  setVistaTecnica: (v: boolean) => void;
  toggleModulo: (k: ClaveModulo) => void;
  setHotspot: (h: HotspotActivo | null) => void;
  irAWaypoint: (id: string, usarModoSugerido?: boolean) => void;
  setDivisor: (x: number) => void;
  setJoystick: (x: number, y: number) => void;
  setEnXR: (v: boolean, ar?: boolean) => void;
  setVehiculos: (v: boolean) => void;
  setModoRender: (v: boolean) => void;
  setCalidadReducida: (v: boolean) => void;
  pedirCaptura: () => void;
}

export const useEscena = create<EstadoEscena>((set, get) => ({
  estado: propuestaConfig.escena.estadoInicial,
  modoNav: propuestaConfig.escena.modoInicial,
  horario: propuestaConfig.escena.horarioInicial,
  vistaTecnica: false,
  modulos: { ...propuestaConfig.modulosPropuesta },
  hotspot: null,
  waypoint: null,
  divisor: 0.5,
  joystick: { x: 0, y: 0 },
  enXR: false,
  enAR: false,
  vehiculos: true,
  modoRender: false,
  calidadReducida: false,
  capturaN: 0,
  simVR: false,
  simAR: false,
  navPrevia: propuestaConfig.escena.modoInicial,
  setSimVR: (v) => {
    const st = get();
    if (!v) { set({ simVR: false, simAR: false, modoNav: st.navPrevia }); return; }
    set({ simVR: true, simAR: false, navPrevia: st.simVR ? st.navPrevia : st.modoNav, modoNav: 'peaton', estado: st.estado === 'comparar' ? 'propuesta' : st.estado, modoRender: false, vistaTecnica: false, hotspot: null });
    get().irAWaypoint('refugio');
  },
  setSimAR: (simAR) => set({ simAR }),
  setEstado: (estado) => set({ estado, hotspot: null }),
  alternarEstado: () => set({ estado: get().estado === 'propuesta' ? 'actual' : 'propuesta', hotspot: null }),
  setModoNav: (modoNav) => set({ modoNav }),
  setHorario: (horario) => set({ horario }),
  setVistaTecnica: (vistaTecnica) => set({ vistaTecnica }),
  toggleModulo: (k) => set({ modulos: { ...get().modulos, [k]: !get().modulos[k] } }),
  setHotspot: (hotspot) => set({ hotspot }),
  irAWaypoint: (id, usarModoSugerido = false) => {
    const wp = propuestaConfig.waypoints.find((w) => w.id === id);
    if (!wp) return;
    const { waypoint, modoNav, enXR, simVR } = get();
    const cambios: Partial<EstadoEscena> = { waypoint: { id, n: (waypoint?.n ?? 0) + 1 } };
    if (!enXR && (modoNav === 'recorrido' || (usarModoSugerido && !simVR))) cambios.modoNav = wp.modoSugerido;
    set(cambios);
  },
  setDivisor: (divisor) => set({ divisor }),
  setJoystick: (x, y) => set({ joystick: { x, y } }),
  setEnXR: (enXR, ar = false) => set({ enXR, enAR: enXR && ar }),
  setVehiculos: (vehiculos) => set({ vehiculos }),
  setModoRender: (modoRender) => set(modoRender ? { modoRender, vistaTecnica: false, hotspot: null } : { modoRender }),
  setCalidadReducida: (calidadReducida) => set({ calidadReducida }),
  pedirCaptura: () => set({ capturaN: get().capturaN + 1 }),
}));

export const muestraActual = (e: Estado) => e !== 'propuesta';
export const muestraPropuesta = (e: Estado) => e !== 'actual';
