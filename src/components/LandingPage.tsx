import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import './landing.css';

/** Honorarios y hardware en USD (moneda principal). El ARS se calcula con la cotización activa. */
const HONORARIOS = { a: 350, b: 680 };
/** Cotización de respaldo (ARS por USD) si dolarapi.com no responde; también se edita en pantalla. */
const COTIZACION_RESPALDO = 1500;

const VISORES = {
  q2: { nombre: 'Meta Quest 2', corto: '128 GB', usd: 250 },
  q3s: { nombre: 'Meta Quest 3S', corto: '128 GB', usd: 350 },
  pico: { nombre: 'PICO 4 Ultra', corto: '256 GB', usd: 550 },
  q3: { nombre: 'Meta Quest 3', corto: '512 GB', usd: 600 },
  vive: { nombre: 'HTC Vive XR Elite', corto: '', usd: 1_100 },
} as const;
type ClaveVisor = keyof typeof VISORES;
const CLAVES_VISOR = Object.keys(VISORES) as ClaveVisor[];

type Tarjeta = {
  dibujo: 'q2' | 'q3s' | 'pico' | 'q3'; nivel: string; subnivel: string; titulo: string; version: string; recomendado?: boolean;
  pc: string; controles: string; ficha: [string, string][]; precios: { etiqueta?: string; k: ClaveVisor }[];
};
const TARJETAS: Tarjeta[] = [
  {
    dibujo: 'q2', nivel: 'Nivel Económico', subnivel: '2–3 puestos públicos con PC', titulo: 'Meta Quest 2', version: '128 GB',
    pc: 'PC (Link / Air Link) o autónomo básico', controles: '2 controles Touch + Hand Tracking',
    ficha: [['Óptica', 'Fresnel · 1.832 × 1.920 px/ojo'], ['Chip', 'Snapdragon XR2 Gen 1']],
    precios: [{ k: 'q2' }],
  },
  {
    dibujo: 'q3s', nivel: 'Nivel Intermedio', subnivel: 'Recomendado calle AR/VR', titulo: 'Meta Quest 3S', version: '128 GB', recomendado: true,
    pc: 'Autónomo, sin PC', controles: '2 mandos Touch Plus + Hand Tracking',
    ficha: [['Chip', 'Snapdragon XR2 Gen 2'], ['Realidad mixta', 'Passthrough RGB a todo color en Av. Fascio']],
    precios: [{ k: 'q3s' }],
  },
  {
    dibujo: 'pico', nivel: 'Nivel Intermedio Plus', subnivel: 'Alternativa corporativa', titulo: 'PICO 4 Ultra', version: '256 GB · 12 GB RAM',
    pc: 'Autónomo, sin PC', controles: '2 controles sin aro',
    ficha: [['Óptica', 'Pancake · 2.160 × 2.160 px/ojo'], ['Realidad mixta', 'Doble cámara Passthrough 32 MP a color']],
    precios: [{ k: 'pico' }],
  },
  {
    dibujo: 'q3', nivel: 'Nivel Gama Alta', subnivel: 'Máxima calidad', titulo: 'Meta Quest 3 & HTC Vive XR Elite', version: '512 GB · Híbrido PC / autónomo',
    pc: 'Autónomo (Vive XR Elite: híbrido PC / autónomo)', controles: 'Con controles + Hand Tracking',
    ficha: [['Óptica', 'Pancake · 2.064 × 2.208 px · 110° FOV'], ['Realidad mixta', 'Passthrough RGB HD + sensor de profundidad 3D'], ['Vive XR Elite', 'Ajuste dióptrico integrado']],
    precios: [{ etiqueta: 'Desde · Quest 3', k: 'q3' }, { etiqueta: 'Vive XR Elite', k: 'vive' }],
  },
];

const CERO: Record<ClaveVisor, number> = { q2: 0, q3s: 0, pico: 0, q3: 0, vive: 0 };
const PRESETS: { id: string; nombre: string; detalle: string; cant: Record<ClaveVisor, number> }[] = [
  { id: 'eco', nombre: 'Económico', detalle: '3× Quest 2 PC', cant: { ...CERO, q2: 3 } },
  { id: 'calle', nombre: 'Recomendado Calle', detalle: '3× Quest 3S + 1× Quest 3', cant: { ...CERO, q3s: 3, q3: 1 } },
  { id: 'pro', nombre: 'Institucional Pro', detalle: '2× Quest 3 + 1× Vive XR Elite', cant: { ...CERO, q3: 2, vive: 1 } },
];
const KIT = {
  fundas: { nombre: 'Fundas de silicona lavables', detalle: 'por visor', usd: 25, porVisor: true },
  correas: { nombre: 'Correas con batería externa 10.000 mAh', detalle: 'por visor', usd: 65, porVisor: true },
  router: { nombre: 'Router Wi-Fi dedicado para Casting', detalle: 'una unidad', usd: 90, porVisor: false },
} as const;
type ClaveKit = keyof typeof KIT;

const num = (n: number) => Math.round(n).toLocaleString('es-AR');
const usd = (n: number) => `$${num(n)} USD`;
const ars = (n: number) => `$${num(n)} ARS`;

/* ── Cotización USD → ARS en vivo (dolarapi.com, sin clave) ─────────────────────────── */
type Fuente = 'blue' | 'oficial' | 'manual';
type Cotizacion = {
  fuente: Fuente; valor: number; cargando: boolean; fecha: string | null; enVivo: boolean;
  elegir: (f: Fuente) => void; setManual: (n: number) => void;
};
const CotizacionCtx = createContext<Cotizacion | null>(null);
const useCotizacion = () => useContext(CotizacionCtx)!;

async function pedirDolar(casa: 'blue' | 'oficial') {
  const r = await fetch(`https://dolarapi.com/v1/dolares/${casa}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  const d = (await r.json()) as { venta?: number; fechaActualizacion?: string };
  if (typeof d.venta !== 'number' || !(d.venta > 0)) throw new Error('sin venta');
  return { valor: d.venta, fecha: d.fechaActualizacion ?? null };
}

function useCotizacionEnVivo(): Cotizacion {
  const [fuente, setFuente] = useState<Fuente>('blue');
  const [manual, setManual] = useState(COTIZACION_RESPALDO);
  const [datos, setDatos] = useState<Partial<Record<'blue' | 'oficial', { valor: number; fecha: string | null }>>>({});
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const [blue, oficial] = await Promise.allSettled([pedirDolar('blue'), pedirDolar('oficial')]);
      if (!vivo) return;
      const d = {
        ...(blue.status === 'fulfilled' ? { blue: blue.value } : {}),
        ...(oficial.status === 'fulfilled' ? { oficial: oficial.value } : {}),
      };
      setDatos(d);
      // Blue → fallback Oficial → valor de respaldo editable.
      setFuente(d.blue ? 'blue' : d.oficial ? 'oficial' : 'manual');
      setCargando(false);
    })();
    return () => { vivo = false; };
  }, []);

  const dato = fuente === 'manual' ? undefined : datos[fuente];
  return {
    fuente, cargando, enVivo: !!dato,
    valor: dato?.valor ?? manual,
    fecha: dato?.fecha ?? null,
    elegir: (f) => {
      if (f === 'manual') setManual(Math.round(dato?.valor ?? manual));
      setFuente(f);
    },
    setManual,
  };
}

function textoFecha(iso: string | null) {
  if (!iso) return '';
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '';
  return f.toDateString() === new Date().toDateString()
    ? 'Actualizado hoy'
    : `Actualizado ${f.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}`;
}

function PildoraCotizacion() {
  const c = useCotizacion();
  return (
    <div className="lp-cotiz" aria-live="polite">
      <p className="lp-cotiz-valor">
        <i className={c.enVivo ? 'lp-vivo' : ''} aria-hidden="true" />
        <span>{c.fuente === 'manual' ? 'Cotización manual' : 'Cotización en vivo'}:</span>
        <b className="lp-mono">
          1 USD ={' '}
          {c.fuente === 'manual' ? (
            <>$<input type="number" min={1} step={10} value={c.valor} aria-label="Cotización manual en pesos por dólar"
              onChange={(e) => c.setManual(Math.max(1, Number(e.target.value) || 1))} /> ARS</>
          ) : c.cargando ? '…' : ars(c.valor)}
        </b>
        <span className="lp-cotiz-fecha">
          {c.fuente === 'manual' ? '· Editable' : c.cargando ? '· Consultando dolarapi.com' : c.enVivo ? `· ${textoFecha(c.fecha)}` : '· Sin conexión: valor de respaldo'}
        </span>
      </p>
      <div className="lp-cotiz-fuentes" role="group" aria-label="Fuente de cotización">
        {([['blue', 'Dólar Blue'], ['oficial', 'Dólar Oficial'], ['manual', 'Editar manual']] as [Fuente, string][]).map(([f, t]) => (
          <button key={f} className={c.fuente === f ? 'lp-activo' : ''} aria-pressed={c.fuente === f} onClick={() => c.elegir(f)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

/** USD como cifra principal y, debajo, el equivalente en ARS con la cotización activa. */
function Precio({ monto, etiqueta, grande }: { monto: number; etiqueta?: string; grande?: boolean }) {
  const c = useCotizacion();
  return (
    <p className={`lp-precio ${grande ? 'lp-precio-grande' : ''}`}>
      {etiqueta && <span>{etiqueta}</span>}
      <b>{usd(monto)}</b>
      <small>≈ {c.cargando ? '…' : ars(monto * c.valor)}{grande ? ' según cotización del momento' : ''}</small>
    </p>
  );
}

/* ── Fotos de producto de los visores (public/headsets) ─────────────────────── */
const FOTOS: Record<Tarjeta['dibujo'], { archivo: string; alt: string }[]> = {
  q2: [{ archivo: 'quest2.jpg', alt: 'Meta Quest 2 con sus dos controles Touch' }],
  q3s: [{ archivo: 'quest3s.jpg', alt: 'Meta Quest 3S visto de frente' }],
  pico: [{ archivo: 'pico4ultra.jpg', alt: 'PICO 4 Ultra' }],
  q3: [{ archivo: 'quest3.jpg', alt: 'Meta Quest 3 visto de frente' }, { archivo: 'vive-xr-elite.jpg', alt: 'HTC Vive XR Elite con sus dos mandos' }],
};

function Casco({ tipo }: { tipo: Tarjeta['dibujo'] }) {
  return (
    <div className="lp-fotos">
      {FOTOS[tipo].map((f) => (
        <img key={f.archivo} src={`${import.meta.env.BASE_URL}headsets/${f.archivo}`} alt={f.alt} loading="lazy" />
      ))}
    </div>
  );
}

/** Revelado vertical suave al entrar en pantalla (IntersectionObserver, sin dependencias). */
function useRevelado() {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = raiz.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>('.lp-rev');
    if (!('IntersectionObserver' in window)) return;
    const alto = window.innerHeight;
    els.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < alto && r.bottom > 0) el.classList.add('lp-visible'); });
    root.classList.add('lp-anim');
    const io = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lp-visible'); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return raiz;
}

function Contador({ etiqueta, valor, onChange }: { etiqueta: string; valor: number; onChange: (n: number) => void }) {
  return (
    <div className="lp-contador">
      <button onClick={() => onChange(Math.max(0, valor - 1))} aria-label={`Quitar un ${etiqueta}`}>−</button>
      <output aria-label={`Cantidad de ${etiqueta}`}>{valor}</output>
      <button onClick={() => onChange(Math.min(50, valor + 1))} aria-label={`Sumar un ${etiqueta}`}>+</button>
    </div>
  );
}

function Calculadora() {
  const c = useCotizacion();
  const [cant, setCant] = useState<Record<ClaveVisor, number>>(PRESETS[1].cant);
  const [kit, setKit] = useState<Record<ClaveKit, boolean>>({ fundas: false, correas: false, router: false });
  const visores = CLAVES_VISOR.reduce((t, k) => t + cant[k], 0);
  const lineas = [
    ...CLAVES_VISOR.filter((k) => cant[k] > 0).map((k) => ({
      k, n: cant[k], nombre: VISORES[k].corto ? `${VISORES[k].nombre} (${VISORES[k].corto})` : VISORES[k].nombre, usd: cant[k] * VISORES[k].usd,
    })),
    ...(Object.keys(KIT) as ClaveKit[]).filter((k) => kit[k] && (!KIT[k].porVisor || visores > 0)).map((k) => {
      const n = KIT[k].porVisor ? visores : 1;
      return { k, n, nombre: KIT[k].nombre, usd: n * KIT[k].usd };
    }),
  ];
  const total = lineas.reduce((t, l) => t + l.usd, 0);
  const activo = PRESETS.find((p) => CLAVES_VISOR.every((k) => p.cant[k] === cant[k]))?.id;
  const conv = (n: number) => (c.cargando ? '…' : ars(n * c.valor));

  return (
    <div className="lp-grilla lp-calc">
      <div className="lp-calc-controles">
        <p className="lp-micro">Presets de flota</p>
        <div className="lp-presets" role="group" aria-label="Presets de flota">
          {PRESETS.map((p) => (
            <button key={p.id} className={`lp-preset-btn ${activo === p.id ? 'lp-activo' : ''}`} aria-pressed={activo === p.id} onClick={() => setCant(p.cant)}>
              <strong>{p.nombre}</strong>
              <span className="lp-mono">{p.detalle}</span>
            </button>
          ))}
        </div>
        <p className="lp-micro lp-micro-sep">Visores</p>
        {CLAVES_VISOR.map((k) => (
          <div className="lp-calc-fila" key={k}>
            <div>
              <strong>{VISORES[k].nombre} {VISORES[k].corto && <small>{VISORES[k].corto}</small>}</strong>
              <span className="lp-mono">{usd(VISORES[k].usd)} · ≈ {conv(VISORES[k].usd)} por unidad</span>
            </div>
            <Contador etiqueta={VISORES[k].nombre} valor={cant[k]} onChange={(v) => setCant({ ...cant, [k]: v })} />
          </div>
        ))}
        <p className="lp-micro lp-micro-sep">Accesorios opcionales</p>
        {(Object.keys(KIT) as ClaveKit[]).map((k) => (
          <label className="lp-toggle" key={k}>
            <input type="checkbox" role="switch" checked={kit[k]} onChange={(e) => setKit({ ...kit, [k]: e.target.checked })} />
            <span className="lp-toggle-pista" aria-hidden="true" />
            <span>
              <em>{KIT[k].nombre}</em>
              <span className="lp-mono">{usd(KIT[k].usd)}{KIT[k].porVisor ? '/u' : ''} · {KIT[k].detalle}</span>
            </span>
          </label>
        ))}
      </div>
      <aside className="lp-factura">
        <p className="lp-micro">Resumen de inversión · Hardware</p>
        <ul>
          {lineas.length === 0 && <li className="lp-factura-vacia">Sin ítems seleccionados</li>}
          {lineas.map((l) => (
            <li key={l.k}>
              <span>{l.n}× {l.nombre}</span>
              <b>{usd(l.usd)}<small>≈ {conv(l.usd)}</small></b>
            </li>
          ))}
        </ul>
        <div className="lp-factura-total">
          <span>Total estimado</span>
          <b>{usd(total)}</b>
          <small>≈ {conv(total)}</small>
        </div>
        <PildoraCotizacion />
        <p className="lp-nota">Valores estimativos de referencia. El total en pesos se recalcula con la cotización activa.</p>
      </aside>
    </div>
  );
}

function Encabezado({ indice, titulo, children }: { indice: string; titulo: ReactNode; children?: ReactNode }) {
  const [n, resto] = indice.split(' / ');
  return (
    <header className="lp-grilla lp-encabezado lp-rev">
      <p className="lp-indice"><b className="lp-badge">{n} /</b> {resto}</p>
      <div>
        <h2>{titulo}</h2>
        {children}
      </div>
    </header>
  );
}

const IMG = (n: string) => `${import.meta.env.BASE_URL}img/${n}.jpg`;
/** Ángulos clave del Modo Stand que se previsualizan en la portada (renders del propio modelo 3D). */
const ANGULOS = [
  { id: 'nodo', n: '01', tab: 'Modo Stand · Nodo Educativo', titulo: 'Nodo de Transporte Educativo', cota: 'DÁRSENA 18.0 m · VEREDA NORTE', img: IMG('stand-nodo'), alt: 'Render: refugio inteligente, tótem de seguridad y dársena del Nodo Educativo' },
  { id: 'ascensor', n: '02', tab: 'Ascensor Urbano 2', titulo: 'Explanada del Ascensor Urbano 2', cota: 'CONEXIÓN PEATONAL 10.0 m', img: IMG('stand-ascensor'), alt: 'Render: tótem y pórtico del Ascensor Urbano 2' },
  { id: 'corredor', n: '03', tab: 'Corredor Completo', titulo: 'Senador Pérez – Lamadrid – Balcarce', cota: '03 CARRILES · SENTIDO ESTE → OESTE', img: IMG('stand-corredor'), alt: 'Render aéreo del corredor completo de Av. Fascio' },
];

export function LandingPage({ onAbrirVisor }: { onAbrirVisor: (stand?: boolean) => void }) {
  const raiz = useRevelado();
  const [angulo, setAngulo] = useState(0);
  const [arriba, setArriba] = useState(true);
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const alScroll = () => setArriba(el.scrollTop < 40);
    el.addEventListener('scroll', alScroll, { passive: true });
    return () => el.removeEventListener('scroll', alScroll);
  }, [raiz]);
  const cotizacion = useCotizacionEnVivo();
  return (
    <CotizacionCtx.Provider value={cotizacion}>
    <div className="lp" id="inicio" ref={raiz}>
      <nav className={`lp-nav ${arriba ? 'lp-nav-clara' : ''}`}>
        <a className="lp-marca" href="#inicio">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <rect x="2.5" y="2.5" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1" />
            <path d="M2.5 15.5h19M8.5 2.5v19M8.5 9h13" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
          <span className="lp-marca-txt">CORREDOR AV. FASCIO · XR</span>
        </a>
        <div className="lp-anclas">
          <a href="#proyecto"><i>01</i> Proyecto</a>
          <a href="#visores"><i>02</i> Visores XR</a>
          <a href="#calculadora"><i>03</i> Calculadora</a>
          <a href="#honorarios"><i>04</i> Honorarios</a>
        </div>
        <button className="lp-btn lp-btn-pral lp-btn-chico" onClick={() => onAbrirVisor()}>EXPLORAR GEMELO 3D ↗</button>
      </nav>

      <header className="lp-hero lp-stand">
        {ANGULOS.map((a, i) => (
          <img key={a.id} className={`lp-hero-fondo ${i === angulo ? 'lp-activo' : ''}`} src={a.img} alt="" aria-hidden="true" loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
        <div className="lp-hero-velo" aria-hidden="true" />
        <div className="lp-stand-grilla">
          <div className="lp-stand-texto">
            <p className="lp-stand-badges lp-rev">
              <span className="lp-chip lp-chip-vivo"><i />MODO STAND · ESCALA 1:1</span>
              <span className="lp-chip">WEBXR / AR</span>
            </p>
            <h1 className="lp-rev">La nueva <em>Avenida Fascio</em>, lista para mostrar en el stand.</h1>
            <p className="lp-hero-bajada lp-rev">
              Nodo de Transporte Educativo junto al Ascensor Urbano 2, sobre Av. Gdor. José María Fascio (900–1100): 3 carriles de sentido único,
              carril exclusivo bus y conexión peatonal a <span className="lp-mono">10 m</span> del Ascensor. Se recorre en pantalla, en visor VR, en Realidad Mixta o como maqueta AR en el celular.
            </p>
            <div className="lp-ctas lp-rev">
              <button className="lp-btn lp-btn-pral" onClick={() => onAbrirVisor(true)}>Entrar en Modo Stand 3D →</button>
              <a className="lp-btn lp-btn-linea" href="./ar/">Maqueta AR en el celular ↗</a>
              <a className="lp-btn lp-btn-linea" href="#visores">Simular Recorrido / Presupuesto ↓</a>
            </div>
          </div>
          <div className="lp-stand-panel lp-rev">
            <div className="lp-stand-cabecera">
              <span><i />VISTA PREVIA · MODO STAND</span>
              <span className="lp-mono">{ANGULOS[angulo].n} / 03</span>
            </div>
            <figure className="lp-stand-marco">
              {ANGULOS.map((a, i) => (
                <img key={a.id} className={i === angulo ? 'lp-activo' : ''} src={a.img} alt={a.alt} loading={i === 0 ? 'eager' : 'lazy'} />
              ))}
              <figcaption>
                <strong>{ANGULOS[angulo].titulo}</strong>
                <span className="lp-mono">{ANGULOS[angulo].cota}</span>
              </figcaption>
            </figure>
            <div className="lp-stand-tabs" role="tablist" aria-label="Ángulos del Modo Stand">
              {ANGULOS.map((a, i) => (
                <button key={a.id} role="tab" aria-selected={i === angulo} className={i === angulo ? 'lp-activo' : ''} onClick={() => setAngulo(i)}>
                  <span className="lp-mono">{a.n}</span>{a.tab}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lp-meta">
          <span>SAN SALVADOR DE JUJUY · AV. GDOR. J. M. FASCIO (900–1100)</span>
          <span className="lp-mono">RENDERS DEL MODELO 3D · ESCALA 1:1</span>
          <span>PROPUESTA ADRIANO MORONE · LIC. SOL BRENDA SALAS</span>
        </div>
      </header>

      <div className="lp-sec lp-marfil lp-banda-specs">
        <ul className="lp-specs lp-rev">
          <li><b>18.0 m</b><span>Dársena Exclusiva</span></li>
          <li><b>10.0 m</b><span>Conexión Ascensor Urbano 2</span></li>
          <li><b>03 Carriles</b><span>Sentido Único Este → Oeste</span></li>
          <li><b>VR + AR</b><span>WebXR Multiplataforma</span></li>
        </ul>
      </div>

      <section className="lp-sec" id="proyecto">
        <Encabezado indice="01 / VISIÓN Y DOBLE IMPACTO" titulo={<>Validación técnica en gabinete, <em>participación ciudadana</em> en la calle.</>} />
        <div className="lp-grilla lp-impacto">
          <article className="lp-rev">
            <p className="lp-micro">01.A</p>
            <h3>Rigor Vial &amp; Arquitectónico</h3>
            <p>
              Implantación en Vereda Norte respetando el sentido único Este → Oeste de Av. Fascio, Planta CAD interactiva, modo sin
              vehículos para inspección limpia y arquitectura paramétrica lista para acoplar planos definitivos
              (<span className="lp-mono">.dwg</span> / Revit / SketchUp).
            </p>
          </article>
          <article className="lp-rev">
            <p className="lp-micro">01.B</p>
            <h3>Estación Ciudadana en Av. Fascio (Realidad Mixta)</h3>
            <p>
              Mediante cámaras <i>Passthrough</i> RGB a color, los pasajeros en la parada colocan el visor y ven el nuevo refugio
              superpuesto en tiempo real sobre la vereda real, alternando entre <i>Estado Actual</i> y <i>Propuesta Remodelada</i>.
            </p>
          </article>
        </div>
      </section>

      <section className="lp-sec lp-oscura" id="visores">
        <Encabezado indice="02 / CATÁLOGO ESCALONADO DE VISORES VR & AR" titulo={<>Equipamiento XR desde <em>flota económica con PC</em> hasta gama institucional.</>} />
        <div className="lp-visores">
          {TARJETAS.map((t) => (
            <article key={t.dibujo} className={`lp-visor lp-rev ${t.recomendado ? 'lp-destacado' : ''}`}>
              <p className="lp-visor-nivel"><b className="lp-badge">{t.nivel}</b>{t.recomendado && <b className="lp-badge lp-badge-lleno">Recomendado</b>}</p>
              <Casco tipo={t.dibujo} />
              <h3>{t.titulo}<small>{t.version} · {t.subnivel}</small></h3>
              <ul className="lp-chips">
                <li><i>PC</i>{t.pc}</li>
                <li><i>Control</i>{t.controles}</li>
              </ul>
              <dl>
                {t.ficha.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
              </dl>
              <div className="lp-visor-precios">
                {t.precios.map((p) => <Precio key={p.k} monto={VISORES[p.k].usd} etiqueta={p.etiqueta ?? 'Ref. por unidad'} />)}
              </div>
            </article>
          ))}
        </div>
        <aside className="lp-grilla lp-fuera lp-rev">
          <p className="lp-micro">Nota técnica</p>
          <div>
            <p>
              Fuera de esta propuesta quedan equipos sin mandos físicos como <strong>Apple Vision Pro</strong>{' '}
              (<span className="lp-mono">$3.499 USD</span> ref., control ocular y gestual) y sistemas PCVR cableados
              (<strong>Valve Index</strong> / <strong>Bigscreen Beyond</strong>).
            </p>
            <p className="lp-creditos">
              Fotos: Quest 2, M. Prandstätter (CC BY 2.0) · Quest 3S, WiiBoi (CC BY 4.0) · PICO 4 Ultra, Kachi-lan (CC BY-SA 4.0) ·
              Quest 3, Kyu3a (CC BY-SA 4.0), vía Wikimedia Commons · Vive XR Elite, imagen oficial de HTC.
            </p>
          </div>
        </aside>
      </section>

      <section className="lp-sec lp-marfil" id="calculadora">
        <Encabezado indice="03 / CALCULADORA DE INVERSIÓN EN HARDWARE" titulo={<>Armá la flota, <em>mirá el total</em> en dólares y en pesos.</>} />
        <Calculadora />
      </section>

      <section className="lp-sec" id="honorarios">
        <Encabezado indice="04 / HONORARIOS PROFESIONALES & CRONOGRAMA" titulo={<>Desarrollo en <em>10 a 14 días</em> corridos.</>} />
        <ol className="lp-fases lp-rev">
          <li><span className="lp-micro">Fase 01 · <span className="lp-mono">Días 1–4</span></span><p>Calibración e integración CAD/BIM.</p></li>
          <li><span className="lp-micro">Fase 02 · <span className="lp-mono">Días 5–9</span></span><p>Render PBR, Modo Noche y optimización 90 FPS.</p></li>
          <li><span className="lp-micro">Fase 03 · <span className="lp-mono">Días 10–14</span></span><p>Interfaz Passthrough AR y puesta a punto presencial en visores.</p></li>
        </ol>
        <div className="lp-honor-barra lp-rev">
          <p className="lp-micro">Modalidades de contratación · USD</p>
          <PildoraCotizacion />
        </div>
        <div className="lp-modalidades">
          <article className="lp-rev">
            <p className="lp-micro">Modalidad A</p>
            <h3>Prototipo Interactivo WebXR<small>Base actual calibrada</small></h3>
            <Precio monto={HONORARIOS.a} grande />
            <p>Adaptación de identidad de campaña, despliegue cloud permanente, comparador Antes/Después y compatibilidad Meta Quest.</p>
          </article>
          <article className="lp-rev lp-destacado">
            <p className="lp-micro">Modalidad B <b className="lp-badge lp-badge-lleno">Recomendada</b></p>
            <h3>Proyecto Ejecutivo Completo + Integración CAD + Soporte Stand</h3>
            <Precio monto={HONORARIOS.b} grande />
            <p>
              Integración de planos arquitectónicos definitivos de la parada, entorno detallado, interfaz espacial Passthrough AR para
              el operativo en Av. Fascio y jornada presencial de configuración y capacitación del equipo.
            </p>
          </article>
        </div>
        <p className="lp-nota lp-rev"><i>50% de anticipo al iniciar la etapa y 50% contra entrega final. Incluye 2 rondas de ajustes técnicos.</i></p>
      </section>

      <footer className="lp-sec lp-oscura lp-pie" id="contacto">
        <div className="lp-grilla">
          <div className="lp-pie-firma">
            <p className="lp-micro">Contacto</p>
            <h3>Lic. Sol Brenda Salas</h3>
            <p><i>Licenciada en Ciencia de Datos · Especialista en Inteligencia Artificial, Visión por Computadora &amp; Tecnologías Inmersivas XR</i></p>
            <div className="lp-links">
              <a href="https://github.com/solsalasdata-arch" target="_blank" rel="noreferrer">GitHub ↗</a>
              <a href="https://www.linkedin.com/in/sol-salas-ds" target="_blank" rel="noreferrer">LinkedIn ↗</a>
            </div>
          </div>
          <button className="lp-btn lp-btn-pral lp-pie-cta" onClick={() => onAbrirVisor()}>Abrir Gemelo Digital 3D →</button>
        </div>
      </footer>
    </div>
    </CotizacionCtx.Provider>
  );
}
