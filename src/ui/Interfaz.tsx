import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useProgress } from '@react-three/drei';
import { propuestaConfig, type ClaveModulo } from '../config/propuestaConfig';
import type { Horario } from '../store/useEscena';
import { useEscena, type Estado, type ModoNav } from '../store/useEscena';
import { xrStore } from '../three/Escena';
import './interfaz.css';
import { Minimapa } from './Minimapa';

const C = propuestaConfig;
const P = C.paletaCampana;

const NOMBRES_MODULO: Record<ClaveModulo, string> = {
  refugioInteligenteLED: 'Refugio inteligente LED',
  pantallaArribosTiempoReal: 'Pantalla de arribos',
  totemSeguridad24hs: 'Tótem de seguridad 24 hs',
  panelesSolaresYUsb: 'Paneles solares y USB',
  darsenaExclusivaColectivos: 'Dársena exclusiva',
  accesibilidadUniversal: 'Accesibilidad universal',
  arboladoYVeredasNuevas: 'Arbolado y veredas',
};

const HORARIOS: { id: Horario; texto: string }[] = [
  { id: 'dia', texto: 'Día' },
  { id: 'dorada', texto: 'Hora dorada' },
  { id: 'tarde', texto: 'Atardecer' },
];

const MODOS: { id: ModoNav; titulo: string; sub: string }[] = [
  { id: 'peaton', titulo: 'Peatón 1:1', sub: 'Caminar en la parada' },
  { id: 'recorrido', titulo: 'Modo Stand', sub: 'Recorrido automático' },
  { id: 'orbital', titulo: 'Maqueta', sub: 'Vista orbital' },
];

function Cargando() {
  const { progress, active } = useProgress();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!active && progress >= 100) {
      const t = setTimeout(() => setVisible(false), 400);
      return () => clearTimeout(t);
    }
  }, [active, progress]);
  if (!visible) return null;
  return (
    <div className="cargando">
      <div className="cargando-caja">
        <div className="cargando-cand">{C.encabezado.titulo}</div>
        <div className="cargando-sub2">{C.encabezado.subtitulo}</div>
        <div className="cargando-titulo">{C.tituloProyecto}</div>
        <div className="cargando-barra"><span style={{ width: `${Math.max(5, progress)}%` }} /></div>
        <div className="cargando-sub">Cargando nodo Av. Fascio y Lamadrid… {Math.round(progress)}%</div>
      </div>
    </div>
  );
}

function Joystick() {
  const setJoystick = useEscena((s) => s.setJoystick);
  const base = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const mover = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    const R = r.width / 2;
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
    setPos({ x: dx, y: dy });
    setJoystick(dx / R, -dy / R);
  };
  const soltar = () => { setPos({ x: 0, y: 0 }); setJoystick(0, 0); };
  return (
    <div
      ref={base}
      className="joystick"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); mover(e); }}
      onPointerMove={(e) => e.buttons && mover(e)}
      onPointerUp={soltar}
      onPointerCancel={soltar}
    >
      <div className="joystick-pomo" style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }} />
    </div>
  );
}

function TarjetaHotspot() {
  const h = useEscena((s) => s.hotspot);
  const set = useEscena((s) => s.setHotspot);
  const enXR = useEscena((s) => s.enXR);
  if (!h || enXR) return null;
  if (h.tipo === 'beneficio') {
    const b = C.beneficios.find((x) => x.id === h.id);
    if (!b) return null;
    return (
      <div className="tarjeta" style={{ '--tc': P.acento } as CSSProperties}>
        <button className="tarjeta-cerrar" onClick={() => set(null)} aria-label="Cerrar">×</button>
        <div className="tarjeta-etiqueta">PROPUESTA · {C.candidato.toUpperCase()}</div>
        <h3>{b.titulo}</h3>
        <p className="tarjeta-beneficio">{b.beneficio}</p>
        <ul>{b.detalles.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
    );
  }
  const p = C.problemasEstadoActual.find((x) => x.id === h.id);
  if (!p) return null;
  return (
    <div className="tarjeta" style={{ '--tc': P.alerta } as CSSProperties}>
      <button className="tarjeta-cerrar" onClick={() => set(null)} aria-label="Cerrar">×</button>
      <div className="tarjeta-etiqueta">ESTADO ACTUAL · PROBLEMA</div>
      <h3>{p.titulo}</h3>
      <p className="tarjeta-beneficio">{p.descripcion}</p>
    </div>
  );
}

/** Interfaz HTML superpuesta (web y tablet). */
export function Interfaz() {
  const s = useEscena();
  const [vrDisponible, setVrDisponible] = useState(false);
  const [panelModulos, setPanelModulos] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);

  useEffect(() => {
    navigator.xr?.isSessionSupported('immersive-vr').then(setVrDisponible).catch(() => setVrDisponible(false));
  }, []);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const st = useEscena.getState();
      if (e.code === 'Space') { e.preventDefault(); st.alternarEstado(); }
      if (/^Digit[1-4]$/.test(e.code)) st.irAWaypoint(C.waypoints[Number(e.code.slice(5)) - 1].id);
      if (e.code === 'KeyC') st.setEstado('comparar');
      if (e.code === 'Escape') st.setHotspot(null);
      if (e.code === 'KeyH') st.setModoRender(!st.modoRender);
    };
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, []);

  const estados: { id: Estado; texto: string; color: string }[] = [
    { id: 'actual', texto: C.etiquetaEstadoActual, color: P.alerta },
    { id: 'propuesta', texto: C.etiquetaPropuesta, color: P.secundario },
    { id: 'comparar', texto: C.etiquetaComparador, color: P.acento },
  ];

  if (s.modoRender && !s.enXR) {
    return (
      <div className="ui" style={{ '--primario': P.primario, '--secundario': P.secundario, '--oscuro': P.oscuro, '--claro': P.claro } as CSSProperties}>
        <Cargando />
        <div className="render-barra">
          {HORARIOS.filter((h) => h.id !== 'tarde').map((h) => (
            <button key={h.id} className={s.horario === h.id ? 'activo' : ''} onClick={() => s.setHorario(h.id)}>{h.id === 'dia' ? 'Día despejado' : 'Hora dorada'}</button>
          ))}
          <button className="render-captura" onClick={() => s.pedirCaptura()}>Capturar Render PNG</button>
          <button onClick={() => s.setModoRender(false)} title="Tecla H">Mostrar UI (H)</button>
        </div>
      </div>
    );
  }

  if (s.enXR) return <div className="aviso-xr">Sesión VR activa — quitate el casco para volver a la vista web.</div>;

  const ayuda =
    s.modoNav === 'peaton' ? 'Arrastrá para mirar · WASD / flechas para caminar · Shift corre'
    : s.modoNav === 'orbital' ? 'Arrastrá para girar · Rueda / pinza para zoom · Clic derecho para desplazar'
    : 'Recorrido automático: alterna solo entre el Antes y el Después';

  return (
    <div className="ui" style={{ '--primario': P.primario, '--secundario': P.secundario, '--acento': P.acento, '--oscuro': P.oscuro, '--claro': P.claro, '--alerta': P.alerta } as CSSProperties}>
      <Cargando />
      <header className="cabecera">
        <div className="cab-cand">{C.encabezado.titulo}</div>
        <div className="cab-esl">{C.encabezado.subtitulo}</div>
        <div className="cab-proy">{C.encabezado.detalle}</div>
      </header>

      <button className="btn-render" onClick={() => s.setModoRender(true)} title="Tecla H">Modo Render (Ocultar UI)</button>
      <button className="btn-menu" onClick={() => setMenuMovil(!menuMovil)} aria-label="Menú">{menuMovil ? '×' : '☰'}</button>

      <div className={`lateral izquierda ${menuMovil ? 'abierto' : ''}`}>
        <div className="panel">
          <div className="panel-titulo">Navegación</div>
          {MODOS.map((m) => (
            <button key={m.id} className={`btn-modo ${s.modoNav === m.id ? 'activo' : ''}`} onClick={() => s.setModoNav(m.id)}>
              <b>{m.titulo}</b><small>{m.sub}</small>
            </button>
          ))}
          <button className={`btn-modo ${s.vistaTecnica ? 'activo' : ''}`} onClick={() => s.setVistaTecnica(!s.vistaTecnica)}>
            <b>Vista técnica BIM</b><small>Wireframe por fase + cotas</small>
          </button>
          <div className="fila">
            {HORARIOS.map((h) => (
              <button key={h.id} className={`btn-chico ${s.horario === h.id ? 'activo' : ''}`} onClick={() => s.setHorario(h.id)}>{h.texto}</button>
            ))}
          </div>
          <button className="btn-vr" disabled={!vrDisponible} onClick={() => xrStore.enterVR()} title={vrDisponible ? '' : 'Abrí este link desde el navegador del Meta Quest'}>
            {vrDisponible ? 'Entrar en VR (Meta Quest)' : 'VR: abrir en Meta Quest'}
          </button>
        </div>
      </div>

      <div className={`lateral derecha ${menuMovil ? 'abierto' : ''}`}>
        <div className="panel">
          <div className="panel-titulo">Planta CAD (clic para ampliar)</div>
          <Minimapa />
        </div>
        <div className="panel">
          <div className="panel-titulo">Vistas rápidas</div>
          {C.waypoints.map((w) => (
            <button key={w.id} className={`btn-wp ${s.waypoint?.id === w.id ? 'activo' : ''}`} onClick={() => { s.irAWaypoint(w.id); setMenuMovil(false); }}>{w.titulo}</button>
          ))}
        </div>
        {C.permitirEditarModulosEnVivo && (
          <div className="panel">
            <button className="panel-titulo plegable" onClick={() => setPanelModulos(!panelModulos)}>
              Módulos de la propuesta {panelModulos ? '▾' : '▸'}
            </button>
            {panelModulos && (Object.keys(NOMBRES_MODULO) as ClaveModulo[]).map((k) => (
              <label key={k} className="modulo">
                <input type="checkbox" checked={s.modulos[k]} onChange={() => s.toggleModulo(k)} />
                <span>{NOMBRES_MODULO[k]}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="inferior">
        {s.estado === 'comparar' && (
          <div className="comparador">
            <span>ESTADO ACTUAL</span>
            <input type="range" min={-18} max={18} step={0.1} value={-s.divisor} onChange={(e) => s.setDivisor(-Number(e.target.value))} />
            <span>PROPUESTA</span>
          </div>
        )}
        <div className="conmutador" role="tablist">
          {estados.map((e) => (
            <button key={e.id} role="tab" aria-selected={s.estado === e.id} className={s.estado === e.id ? 'activo' : ''} style={{ '--c': e.color } as CSSProperties} onClick={() => s.setEstado(e.id)}>
              {e.texto}
            </button>
          ))}
        </div>
        <div className="ayuda">{ayuda} · Tocá los puntos para ver cada mejora</div>
      </div>

      {s.modoNav === 'peaton' && <Joystick />}
      <TarjetaHotspot />
      <footer className="autor">{C.autor}</footer>
    </div>
  );
}
