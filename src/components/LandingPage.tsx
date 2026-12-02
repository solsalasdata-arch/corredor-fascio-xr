import { useEffect, useRef, useState, type ReactNode } from 'react';
import './landing.css';

/** Catálogo escalonado de visores · precios de referencia editables. */
const VISORES = {
  q2: {
    nombre: 'Meta Quest 2', corto: '128 GB', version: '128 GB · PC Link / SteamVR o standalone básico', usd: 250, ars: 650_000,
    arquitectura: 'Conectado a PC (USB-C Link / Air Link) para correr la escena desde escritorio, o autónomo básico.',
    optica: 'Fresnel · 1.832 × 1.920 px por ojo', chip: 'Snapdragon XR2 Gen 1',
    extra: 'VR inmersivo (Passthrough monocromo)', controles: '2 controles Touch + seguimiento de manos',
  },
  q3s: {
    nombre: 'Meta Quest 3S', corto: '128 GB', version: '128 GB', usd: 350, ars: 920_000,
    arquitectura: 'Autónomo, sin PC.',
    optica: 'Fresnel · 1.832 × 1.920 px por ojo', chip: 'Snapdragon XR2 Gen 2',
    extra: 'Passthrough RGB a todo color: Realidad Mixta sobre la calle real', controles: '2 mandos Touch Plus + Hand Tracking',
  },
  pico: {
    nombre: 'PICO 4 Ultra', corto: '256 GB', version: 'ByteDance · 256 GB · 12 GB RAM', usd: 550, ars: 1_380_000,
    arquitectura: 'Autónomo, diseño ergonómico contrapesado.',
    optica: 'Pancake · 2.160 × 2.160 px por ojo', chip: 'Snapdragon XR2 Gen 2',
    extra: 'Cámaras duales Passthrough 32 MP a color', controles: '2 mandos + Hand Tracking',
  },
  q3: {
    nombre: 'Meta Quest 3', corto: '512 GB', version: '512 GB', usd: 600, ars: 1_490_000,
    arquitectura: 'Autónomo, sin PC.',
    optica: 'Pancake · 2.064 × 2.208 px por ojo · 110° FOV', chip: 'Snapdragon XR2 Gen 2',
    extra: 'Passthrough RGB + sensor de profundidad', controles: '2 mandos Touch Plus + Hand Tracking',
  },
  vive: {
    nombre: 'HTC Vive XR Elite', corto: '', version: 'Híbrido autónomo / PC', usd: 1_100, ars: 1_670_000,
    arsNota: 'hasta ~$5.027.800 ARS según importación / pack',
    arquitectura: 'Autónomo o conectado a PC (USB-C / Wi-Fi 6E).',
    optica: 'Pancake · 1.920 × 1.920 px por ojo · 110° FOV', chip: '',
    extra: 'Ajuste dióptrico integrado · batería desmontable en caliente', controles: '2 mandos 6DoF',
  },
} as const;
type ClaveVisor = keyof typeof VISORES;
type Visor = { nombre: string; corto: string; version: string; usd: number; ars: number; arsNota?: string; arquitectura: string; optica: string; chip: string; extra: string; controles: string };
const VISOR: Record<ClaveVisor, Visor> = VISORES;
const CLAVES_VISOR = Object.keys(VISORES) as ClaveVisor[];

const NIVELES: { id: string; titulo: string; subtitulo: string; uso: string; visores: ClaveVisor[] }[] = [
  { id: '01', titulo: 'Económico', subtitulo: 'Flota pública con PC · 2 a 3 unidades', visores: ['q2'],
    uso: 'Alternativa económica para armar un set de 2 o 3 unidades destinadas a rotación ágil del público.' },
  { id: '02', titulo: 'Intermedio', subtitulo: 'Balanceado · Flota callejera AR/VR', visores: ['q3s', 'pico'],
    uso: 'Punto intermedio ideal para mostrar el entorno y la propuesta en Realidad Mixta/Virtual con fluidez y comodidad.' },
  { id: '03', titulo: 'Gama alta', subtitulo: 'Máxima calidad', visores: ['q3', 'vive'],
    uso: 'Máxima nitidez y prestigio para autoridades, arquitectos, prensa o revisión de detalle en gabinete.' },
];

const SIN_CERO: Record<ClaveVisor, number> = { q2: 0, q3s: 0, pico: 0, q3: 0, vive: 0 };
const PRESETS: { id: string; nombre: string; detalle: string; cant: Record<ClaveVisor, number> }[] = [
  { id: 'eco', nombre: 'Económico', detalle: '3× Quest 2 · Set público PC', cant: { ...SIN_CERO, q2: 3 } },
  { id: 'calle', nombre: 'Intermedio / Calle', detalle: '2× Quest 3S + 1× Quest 3', cant: { ...SIN_CERO, q3s: 2, q3: 1 } },
  { id: 'max', nombre: 'Máxima calidad', detalle: '2× Quest 3 512 GB + 1× Vive XR Elite', cant: { ...SIN_CERO, q3: 2, vive: 1 } },
];
const PRESET = PRESETS[1].cant;
const KIT = {
  fundas: { nombre: 'Fundas faciales de silicona lavables', detalle: 'por visor', usd: 25, ars: 35_000, porVisor: true },
  correas: { nombre: 'Correas rígidas con batería externa 10.000 mAh', detalle: 'por visor · jornadas de 5–6 hs', usd: 65, ars: 95_000, porVisor: true },
  router: { nombre: 'Router Wi-Fi portátil dedicado para Casting en tablet/TV', detalle: 'una unidad', usd: 90, ars: 130_000, porVisor: false },
} as const;
type ClaveKit = keyof typeof KIT;

const usd = (n: number) => `$${n.toLocaleString('es-AR')} USD`;
const ars = (n: number) => `$${n.toLocaleString('es-AR')} ARS`;
const FIG_01 = `${import.meta.env.BASE_URL}img/fig01-implantacion.jpg`;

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
  const [cant, setCant] = useState<Record<ClaveVisor, number>>(PRESET);
  const [kit, setKit] = useState<Record<ClaveKit, boolean>>({ fundas: false, correas: false, router: false });
  const visores = CLAVES_VISOR.reduce((t, k) => t + cant[k], 0);
  const lineas = [
    ...CLAVES_VISOR.filter((k) => cant[k] > 0).map((k) => ({ k, n: cant[k], nombre: VISOR[k].corto ? `${VISOR[k].nombre} (${VISOR[k].corto})` : VISOR[k].nombre, usd: cant[k] * VISOR[k].usd, ars: cant[k] * VISOR[k].ars })),
    ...(Object.keys(KIT) as ClaveKit[]).filter((k) => kit[k]).map((k) => {
      const n = KIT[k].porVisor ? visores : 1;
      return { k, n, nombre: KIT[k].nombre, usd: n * KIT[k].usd, ars: n * KIT[k].ars };
    }),
  ];
  const total = lineas.reduce((t, l) => ({ usd: t.usd + l.usd, ars: t.ars + l.ars }), { usd: 0, ars: 0 });
  const activo = PRESETS.find((p) => CLAVES_VISOR.every((k) => p.cant[k] === cant[k]))?.id;

  return (
    <div className="lp-grilla lp-calc">
      <div className="lp-calc-controles">
        <p className="lp-micro">Presets de inversión</p>
        <div className="lp-presets" role="group" aria-label="Presets de inversión">
          {PRESETS.map((p) => (
            <button key={p.id} className={`lp-preset-btn ${activo === p.id ? 'lp-activo' : ''}`} aria-pressed={activo === p.id} onClick={() => setCant(p.cant)}>
              <strong>{p.nombre}</strong>
              <span className="lp-mono">{p.detalle}</span>
            </button>
          ))}
        </div>
        {NIVELES.map((n) => (
          <div key={n.id}>
            <p className="lp-micro lp-micro-sep">Nivel {n.id} · {n.titulo}</p>
            {n.visores.map((k) => (
              <div className="lp-calc-fila" key={k}>
                <div>
                  <strong>{VISOR[k].nombre} {VISOR[k].corto && <small>{VISOR[k].corto}</small>}</strong>
                  <span className="lp-mono">{usd(VISOR[k].usd)} / {ars(VISOR[k].ars)} por unidad</span>
                </div>
                <Contador etiqueta={VISOR[k].nombre} valor={cant[k]} onChange={(v) => setCant({ ...cant, [k]: v })} />
              </div>
            ))}
          </div>
        ))}
        <p className="lp-micro lp-micro-sep">Kit Operativo de Calle</p>
        {(Object.keys(KIT) as ClaveKit[]).map((k) => (
          <label className="lp-toggle" key={k}>
            <input type="checkbox" role="switch" checked={kit[k]} onChange={(e) => setKit({ ...kit, [k]: e.target.checked })} />
            <span className="lp-toggle-pista" aria-hidden="true" />
            <span>
              <em>{KIT[k].nombre}</em>
              <span className="lp-mono">{usd(KIT[k].usd)} / {ars(KIT[k].ars)} · {KIT[k].detalle}</span>
            </span>
          </label>
        ))}
      </div>
      <aside className="lp-factura" aria-live="polite">
        <p className="lp-micro">Ficha de inversión · Estación Av. Fascio</p>
        <ul>
          {lineas.length === 0 && <li className="lp-factura-vacia">Sin ítems seleccionados</li>}
          {lineas.map((l) => (
            <li key={l.k}>
              <span>{l.n}× {l.nombre}</span>
              <b>{usd(l.usd)}<small>{ars(l.ars)}</small></b>
            </li>
          ))}
        </ul>
        <div className="lp-factura-total">
          <span>Total estimado de inversión</span>
          <b>{usd(total.usd)}</b>
          <b>{ars(total.ars)}</b>
        </div>
        <p className="lp-nota">Valores estimativos de referencia, sujetos a la cotización del día, a costos de importación y a la disponibilidad de cada proveedor.</p>
      </aside>
    </div>
  );
}

function Encabezado({ indice, titulo, children }: { indice: string; titulo: ReactNode; children?: ReactNode }) {
  return (
    <header className="lp-grilla lp-encabezado lp-rev">
      <p className="lp-indice">{indice}</p>
      <div>
        <h2>{titulo}</h2>
        {children}
      </div>
    </header>
  );
}

export function LandingPage({ onAbrirVisor }: { onAbrirVisor: () => void }) {
  const raiz = useRevelado();
  return (
    <div className="lp" id="inicio" ref={raiz}>
      <nav className="lp-nav">
        <a className="lp-marca" href="#inicio">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <rect x="2.5" y="2.5" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1" />
            <path d="M2.5 15.5h19M8.5 2.5v19M8.5 9h13" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
          <span className="lp-marca-txt">CORREDOR FASCIO · XR</span>
        </a>
        <div className="lp-anclas">
          <a href="#proyecto"><i>01</i> Proyecto</a>
          <a href="#visores"><i>02</i> Visores XR</a>
          <a href="#calculadora"><i>03</i> Presupuesto</a>
          <a href="#propuesta"><i>04</i> Propuesta</a>
        </div>
        <button className="lp-btn lp-btn-tinta lp-btn-chico" onClick={onAbrirVisor}>EXPLORAR GEMELO 3D ↗</button>
      </nav>

      <header className="lp-sec lp-hero">
        <div className="lp-meta lp-rev">
          <span>SAN SALVADOR DE JUJUY · AV. GDOR. J. M. FASCIO (900–1100)</span>
          <span>PROPUESTA ADRIANO MORONE · LIC. SOL BRENDA SALAS</span>
        </div>
        <h1 className="lp-rev">Arquitectura urbana <em>recorrible</em>, antes de la primera piedra.</h1>
        <div className="lp-grilla lp-hero-grilla">
          <div className="lp-hero-texto lp-rev">
            <p>
              Transformación del Nodo Intermodal de Transporte Educativo junto al Ascensor Urbano 2: Av. Fascio con 3 carriles de
              sentido único Este → Oeste, carril exclusivo de colectivos sobre la Vereda Norte y parada con conexión peatonal
              directa a <span className="lp-mono">10 m</span> del Ascensor.
            </p>
            <div className="lp-ctas">
              <button className="lp-btn lp-btn-pral" onClick={onAbrirVisor}>Abrir Recorrido 3D / VR →</button>
              <a className="lp-btn lp-btn-linea" href="#calculadora">Simular Inversión ↓</a>
            </div>
          </div>
          <figure className="lp-figura lp-rev">
            <div className="lp-figura-marco">
              <img src={FIG_01} alt="Render del modelo 3D: explanada y pórtico del Ascensor Urbano 2 sobre la Vereda Norte de Av. Fascio" loading="eager" />
            </div>
            <figcaption className="lp-mono">FIG 01. IMPLANTACIÓN VEREDA NORTE · ESCALA 1:1 WEBXR</figcaption>
          </figure>
        </div>
        <ul className="lp-specs lp-rev">
          <li><b>18.0 m</b><span>Dársena exclusiva bus en Vereda Norte</span></li>
          <li><b>10.0 m</b><span>Conexión peatonal al Ascensor Urbano 2</span></li>
          <li><b>03 Carriles</b><span>Sentido único Este → Oeste demarcado</span></li>
          <li><b>360° XR</b><span>Compatible Web, Móvil y Meta Quest</span></li>
        </ul>
      </header>

      <section className="lp-sec" id="proyecto">
        <Encabezado indice="01 / CONCEPTO" titulo={<>Validación técnica en gabinete, <em>participación ciudadana</em> en la calle.</>} />
        <div className="lp-grilla lp-impacto">
          <article className="lp-rev">
            <p className="lp-micro">A.</p>
            <h3>Rigor Vial &amp; Arquitectónico</h3>
            <p>
              Implantación en Vereda Norte respetando el sentido único Este → Oeste de Av. Fascio, Planta CAD interactiva, modo sin
              vehículos para inspección de calzada y estructura paramétrica lista para acoplar planos definitivos
              (<span className="lp-mono">.dwg</span> / Revit / SketchUp).
            </p>
          </article>
          <article className="lp-rev">
            <p className="lp-micro">B.</p>
            <h3>Estación Ciudadana en Av. Fascio (Realidad Mixta)</h3>
            <p>
              Mediante cámaras <i>Passthrough</i> RGB a color, los pasajeros que esperan el colectivo se colocan el visor y observan
              el nuevo refugio inteligente superpuesto en escala 1:1 sobre la vereda real, alternando entre <i>Estado Actual</i> y{' '}
              <i>Propuesta Remodelada</i>.
            </p>
          </article>
        </div>
      </section>

      <section className="lp-sec lp-oscura" id="visores">
        <Encabezado indice="02 / HARDWARE XR" titulo={<>Equipamiento XR <em>escalonado</em>, del set público a la máxima calidad.</>}>
          <p className="lp-lead">Tres niveles de inversión con ficha técnica, arquitectura de uso, controles y precio de referencia por unidad.</p>
        </Encabezado>
        <div className="lp-niveles">
          {NIVELES.map((n) => (
            <div className="lp-grilla lp-nivel" key={n.id}>
              <div className="lp-nivel-info lp-rev">
                <p className="lp-micro">Nivel {n.id}</p>
                <h3>{n.titulo}<small>{n.subtitulo}</small></h3>
                <p>{n.uso}</p>
              </div>
              <div className={`lp-visores lp-visores-${n.visores.length}`}>
                {n.visores.map((k) => {
                  const v = VISOR[k];
                  return (
                    <article key={k} className={`lp-visor lp-rev ${k === 'q3s' ? 'lp-destacado' : ''}`}>
                      <h3>{v.nombre}<small>{v.version}</small></h3>
                      <dl>
                        <dt>Arquitectura</dt><dd>{v.arquitectura}</dd>
                        <dt>Óptica</dt><dd>{v.optica}</dd>
                        {v.chip && <><dt>Chip</dt><dd>{v.chip}</dd></>}
                        <dt>{k === 'vive' ? 'Ergonomía' : 'Realidad mixta'}</dt><dd>{v.extra}</dd>
                        <dt>Controles</dt><dd>{v.controles}</dd>
                      </dl>
                      <p className="lp-precio">
                        <span>Ref. por unidad</span><b>{usd(v.usd)}</b><b>{ars(v.ars)}</b>
                        {v.arsNota && <small>{v.arsNota}</small>}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <aside className="lp-grilla lp-fuera lp-rev">
          <p className="lp-micro">Fuera de propuesta</p>
          <div>
            <p>
              Equipos de gama ultra-alta o especializada como <strong>Apple Vision Pro</strong>{' '}
              (<span className="lp-mono">~$3.499 USD / ~$7.703.491 ARS</span> ref.) o visores PCVR dedicados tipo{' '}
              <strong>Bigscreen Beyond</strong> operan sin mandos tradicionales en la caja base: gestos y seguimiento ocular, o
              accesorios y estaciones base por separado. En esta propuesta se priorizan visores con interacción simple por manos y mandos.
            </p>
          </div>
        </aside>
      </section>

      <section className="lp-sec" id="calculadora">
        <Encabezado indice="03 / PRESUPUESTO" titulo={<>Calculadora de inversión <em>de flota</em>.</>}>
          <p className="lp-lead">Elegí la cantidad de visores y el kit operativo de calle; la ficha se actualiza en vivo.</p>
        </Encabezado>
        <Calculadora />
      </section>

      <section className="lp-sec lp-blanca" id="propuesta">
        <Encabezado indice="04 / PROPUESTA" titulo={<>Desarrollo &amp; <em>honorarios</em>.</>}>
          <p className="lp-lead">Cronograma en 3 fases, de 10 a 14 días corridos.</p>
        </Encabezado>
        <ol className="lp-fases lp-rev">
          <li><span className="lp-micro">Fase 01 · <span className="lp-mono">Días 1–4</span></span><p>Integración CAD/BIM.</p></li>
          <li><span className="lp-micro">Fase 02 · <span className="lp-mono">Días 5–9</span></span><p>Render PBR &amp; optimización a 90 FPS.</p></li>
          <li><span className="lp-micro">Fase 03 · <span className="lp-mono">Días 10–14</span></span><p>Interfaz Passthrough AR &amp; puesta a punto en visores.</p></li>
        </ol>
        <div className="lp-modalidades">
          <article className="lp-rev">
            <p className="lp-micro">Modalidad A</p>
            <h3>Prototipo Interactivo WebXR <small>Base Actual Calibrada</small></h3>
            <p className="lp-precio"><b>$450.000 ARS</b></p>
            <p>Adaptación de identidad de campaña, deploy cloud permanente, comparador Antes/Después y compatibilidad Meta Quest.</p>
          </article>
          <article className="lp-rev lp-destacado">
            <p className="lp-micro">Modalidad B · Recomendada</p>
            <h3>Proyecto Ejecutivo Completo + Integración CAD + Soporte Stand</h3>
            <p className="lp-precio"><b>$850.000 ARS</b></p>
            <p>
              Integración de planos arquitectónicos definitivos de la parada, entorno detallado, interfaz espacial Passthrough AR
              personalizada para el operativo en Av. Fascio y jornada presencial de configuración/capacitación del staff.
            </p>
          </article>
        </div>
        <p className="lp-nota lp-rev"><i>50% de anticipo al iniciar y 50% contra entrega final. Incluye 2 rondas de ajustes técnicos.</i></p>
      </section>

      <footer className="lp-sec lp-oscura lp-pie" id="contacto">
        <div className="lp-grilla">
          <div className="lp-pie-firma">
            <p className="lp-micro">Contacto</p>
            <h3>Lic. Sol Brenda Salas</h3>
            <p><i>Licenciada en Ciencia de Datos · Especialista en IA, Visión por Computadora &amp; Tecnologías Inmersivas XR</i></p>
            <p className="lp-links">
              <a href="https://github.com/solsalasdata-arch" target="_blank" rel="noreferrer">GitHub ↗</a>
              <a href="https://www.linkedin.com/in/sol-salas-ds" target="_blank" rel="noreferrer">LinkedIn ↗</a>
            </p>
          </div>
          <div className="lp-pie-cta">
            <button className="lp-btn lp-btn-pral" onClick={onAbrirVisor}>Iniciar Experiencia 3D / VR →</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
