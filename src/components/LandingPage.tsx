import { useState } from 'react';
import './landing.css';

/** Precios de referencia (editables). */
const VISORES = {
  q2: {
    nombre: 'Meta Quest 2 (128 GB)', marca: 'Meta', nivel: 'Nivel Económico / Entrada', usd: 250, ars: 650_000,
    lentes: 'Fresnel', resolucion: '1.832 × 1.920 px', chip: 'Snapdragon XR2 Gen 1', mixta: 'VR inmersivo (Passthrough monocromo)',
    uso: 'Recorrer el modelo 3D con presupuesto ajustado',
    texto: 'Ideal para recorrer el modelo 3D con presupuesto ajustado.',
  },
  q3s: {
    nombre: 'Meta Quest 3S (128 GB)', marca: 'Meta', nivel: 'Viable · Recomendado para Flota de Pasajeros', usd: 350, ars: 920_000,
    lentes: 'Fresnel', resolucion: '1.832 × 1.920 px', chip: 'Snapdragon XR2 Gen 2', mixta: 'Passthrough RGB a todo color + Hand Tracking · ~2,5 hs batería',
    uso: 'Flota de atención a pasajeros',
    texto: 'La mejor relación costo-beneficio para comprar varias unidades y que los pasajeros vean el refugio en Realidad Mixta sobre la vereda real de Av. Fascio.',
  },
  pico: {
    nombre: 'PICO 4 Ultra (ByteDance · 256 GB)', marca: 'PICO (ByteDance)', nivel: 'Alternativa Corporativa de Alta Nitidez', usd: 550, ars: 1_380_000,
    lentes: 'Pancake', resolucion: '2.160 × 2.160 px', chip: 'Snapdragon XR2 Gen 2', mixta: 'Doble cámara Passthrough 32 MP a todo color',
    uso: 'Equipos técnicos y corporativos',
    texto: 'Diseño ultraligero y balanceado, con la batería en la parte trasera.',
  },
  q3: {
    nombre: 'Meta Quest 3 (512 GB)', marca: 'Meta', nivel: 'Nivel Pro / Institucional · Autoridades y Prensa', usd: 600, ars: 1_490_000,
    lentes: 'Pancake · 110° FOV', resolucion: '2.064 × 2.208 px', chip: 'Snapdragon XR2 Gen 2', mixta: 'Passthrough RGB + sensor de profundidad 3D',
    uso: 'Autoridades, prensa y arquitectos',
    texto: 'Máxima nitidez para revisar detalles constructivos y para las demostraciones a autoridades y prensa.',
  },
};
type ClaveVisor = keyof typeof VISORES;
const CLAVES_VISOR = Object.keys(VISORES) as ClaveVisor[];
const PRESET: Record<ClaveVisor, number> = { q2: 0, q3s: 3, pico: 0, q3: 1 };
const KIT = {
  fundas: { nombre: 'Fundas faciales de silicona lavables', detalle: 'por visor', usd: 25, ars: 35_000, porVisor: true },
  correas: { nombre: 'Correas rígidas con batería externa 10.000 mAh', detalle: 'por visor · jornadas de 5–6 hs', usd: 65, ars: 95_000, porVisor: true },
  router: { nombre: 'Router Wi-Fi portátil dedicado para Casting en pantalla externa', detalle: 'una unidad', usd: 90, ars: 130_000, porVisor: false },
} as const;
type ClaveKit = keyof typeof KIT;

const usd = (n: number) => `$${n.toLocaleString('es-AR')} USD`;
const ars = (n: number) => `$${n.toLocaleString('es-AR')} ARS`;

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
  const subV = CLAVES_VISOR.reduce((t, k) => ({ usd: t.usd + cant[k] * VISORES[k].usd, ars: t.ars + cant[k] * VISORES[k].ars }), { usd: 0, ars: 0 });
  const subA = (Object.keys(KIT) as ClaveKit[]).reduce(
    (t, k) => {
      if (!kit[k]) return t;
      const n = KIT[k].porVisor ? visores : 1;
      return { usd: t.usd + n * KIT[k].usd, ars: t.ars + n * KIT[k].ars };
    },
    { usd: 0, ars: 0 },
  );
  const preset = () => { setCant(PRESET); setKit({ fundas: true, correas: true, router: true }); };

  return (
    <div className="lp-calc">
      <div className="lp-calc-controles">
        {CLAVES_VISOR.map((k) => (
          <div className="lp-calc-fila" key={k}>
            <div>
              <strong>{VISORES[k].nombre}</strong>
              <span className="lp-mono">{usd(VISORES[k].usd)} / {ars(VISORES[k].ars)} por unidad</span>
            </div>
            <Contador etiqueta={VISORES[k].nombre} valor={cant[k]} onChange={(n) => setCant({ ...cant, [k]: n })} />
          </div>
        ))}
        <p className="lp-etiqueta">Kit Operativo de Calle</p>
        {(Object.keys(KIT) as ClaveKit[]).map((k) => (
          <label className="lp-check" key={k}>
            <input type="checkbox" checked={kit[k]} onChange={(e) => setKit({ ...kit, [k]: e.target.checked })} />
            <span>
              <em>{KIT[k].nombre}</em>
              <span className="lp-mono">{usd(KIT[k].usd)} / {ars(KIT[k].ars)} · {KIT[k].detalle}</span>
            </span>
          </label>
        ))}
        <button className="lp-btn lp-btn-linea" onClick={preset}>
          Cargar Preset Recomendado: Estación Av. Fascio (3× Quest 3S + 1× Quest 3 + Kit Calle)
        </button>
      </div>
      <aside className="lp-resumen" aria-live="polite">
        <p className="lp-etiqueta">Resumen de inversión</p>
        <dl>
          <dt>Subtotal visores ({visores})</dt>
          <dd>{usd(subV.usd)}<small>{ars(subV.ars)}</small></dd>
          <dt>Subtotal accesorios</dt>
          <dd>{usd(subA.usd)}<small>{ars(subA.ars)}</small></dd>
        </dl>
        <div className="lp-total">
          <span>Total Estimado</span>
          <b>{usd(subV.usd + subA.usd)}</b>
          <b>{ars(subV.ars + subA.ars)}</b>
        </div>
        <p className="lp-nota">Valores de referencia, sujetos a la cotización del día y a la disponibilidad de cada proveedor.</p>
      </aside>
    </div>
  );
}

export function LandingPage({ onAbrirVisor }: { onAbrirVisor: () => void }) {
  return (
    <div className="lp" id="inicio">
      <nav className="lp-nav">
        <a className="lp-marca" href="#inicio">CORREDOR AV. FASCIO · XR</a>
        <div className="lp-anclas">
          <a href="#proyecto">Proyecto</a>
          <a href="#visores">Visores VR/AR</a>
          <a href="#calculadora">Calculadora</a>
          <a href="#propuesta">Propuesta</a>
        </div>
        <button className="lp-btn lp-btn-pral lp-btn-chico" onClick={onAbrirVisor}>Abrir Gemelo Digital 3D →</button>
      </nav>

      <header className="lp-sec lp-oscura lp-hero">
        <p className="lp-etiqueta">PROPUESTA DE INNOVACIÓN URBANA &amp; XR · SAN SALVADOR DE JUJUY</p>
        <h1>El futuro de <em>Avenida Fascio</em>, recorrible antes de construir.</h1>
        <p className="lp-bajada">
          Visualización arquitectónica en Realidad Virtual y Mixta (AR) del Nodo Intermodal de Transporte Educativo junto al
          Ascensor Urbano 2 (entre Balcarce y Av. Senador Pérez). Una herramienta de validación técnica para profesionales y de
          participación ciudadana a escala 1:1.
        </p>
        <div className="lp-ctas">
          <button className="lp-btn lp-btn-pral" onClick={onAbrirVisor}>Explorar Demo Interactiva 3D →</button>
          <a className="lp-btn lp-btn-linea" href="#calculadora">Simular Inversión en Visores ↓</a>
        </div>
        <ul className="lp-metricas">
          <li><b>18.0 m</b><span>Dársena Exclusiva</span></li>
          <li><b>10 m</b><span>Conexión Directa Ascensor Urbano</span></li>
          <li><b>3 Escenarios</b><span>Día / Hora Dorada / Noche</span></li>
          <li><b>WebXR + AR</b><span>Sin cables ni PC</span></li>
        </ul>
      </header>

      <section className="lp-sec lp-clara" id="proyecto">
        <p className="lp-etiqueta">Doble impacto</p>
        <h2>Técnico y <em>ciudadano</em>.</h2>
        <div className="lp-dos">
          <article>
            <span className="lp-num">01</span>
            <h3>Validación Técnica &amp; Arquitectónica</h3>
            <p>
              Implantación vial en Vereda Norte respetando el sentido único Este → Oeste, Planta CAD interactiva, modo sin
              vehículos para inspección de calzada y estructura paramétrica lista para integrar planos definitivos
              (<span className="lp-mono">.dwg</span> / Revit / SketchUp).
            </p>
          </article>
          <article>
            <span className="lp-num">02</span>
            <h3>Estación Ciudadana en Av. Fascio (VR + Realidad Mixta)</h3>
            <p>
              Mediante <i>Passthrough</i> RGB a color, los pasajeros que esperan el colectivo en Av. Fascio ven la nueva parada
              inteligente superpuesta en escala 1:1 sobre la calle real, alternando entre <i>Estado Actual</i> y{' '}
              <i>Propuesta Remodelada</i>.
            </p>
          </article>
        </div>
        <button className="lp-btn lp-btn-pral" onClick={onAbrirVisor}>Explorar Gemelo Digital 3D →</button>
      </section>

      <section className="lp-sec lp-oscura" id="visores">
        <p className="lp-etiqueta">Comparativa de visores</p>
        <h2>Visores standalone: <em>sin PC ni cables</em>.</h2>
        <p className="lp-bajada">
          Cuatro visores autónomos, del más económico al más profesional: procesan la escena en el propio casco, sin computadora
          ni cables. Los modelos con <i>Passthrough</i> a color permiten Realidad Mixta en la vía pública.
        </p>
        <div className="lp-cuatro lp-tarjetas">
          {CLAVES_VISOR.map((k) => (
            <article key={k} className={`lp-tarjeta ${k === 'q3s' ? 'lp-destacada' : ''}`}>
              <p className="lp-etiqueta">{VISORES[k].nivel}</p>
              <h3>{VISORES[k].nombre.replace(/ \(.*\)$/, '')} <small>{VISORES[k].nombre.match(/\((.*)\)$/)?.[1]}</small></h3>
              <p>{VISORES[k].texto}</p>
              <p className="lp-precio"><b>{usd(VISORES[k].usd)}</b> / <b>{ars(VISORES[k].ars)}</b> <span>por unidad · precio de referencia</span></p>
            </article>
          ))}
        </div>
        <div className="lp-tabla-scroll">
          <table className="lp-tabla">
            <thead><tr><th></th>{CLAVES_VISOR.map((k) => <th key={k}>{VISORES[k].nombre}</th>)}</tr></thead>
            <tbody>
              {([
                ['Marca', 'marca', false], ['Nivel', 'nivel', false], ['Uso sugerido', 'uso', false], ['Lentes', 'lentes', false], ['Resolución por ojo', 'resolucion', true],
                ['Chip', 'chip', false], ['Realidad Mixta', 'mixta', false],
              ] as const).map(([titulo, campo, mono]) => (
                <tr key={campo}><th>{titulo}</th>{CLAVES_VISOR.map((k) => <td key={k} className={mono ? 'lp-mono' : undefined}>{VISORES[k][campo]}</td>)}</tr>
              ))}
              <tr><th>Precio de referencia</th>{CLAVES_VISOR.map((k) => <td key={k} className="lp-mono">{usd(VISORES[k].usd)} / {ars(VISORES[k].ars)}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="lp-sec lp-clara" id="calculadora">
        <p className="lp-etiqueta">Calculadora interactiva</p>
        <h2>Inversión en <em>hardware</em>.</h2>
        <p className="lp-bajada">Armá la estación de campaña: elegí la cantidad de visores y el kit operativo, y el total se actualiza en vivo.</p>
        <Calculadora />
      </section>

      <section className="lp-sec lp-oscura" id="propuesta">
        <p className="lp-etiqueta">Propuesta de Desarrollo XR &amp; Honorarios</p>
        <h2>De la base actual al <em>proyecto ejecutivo</em>.</h2>
        <p className="lp-bajada">Cronograma en 3 etapas, de 10 a 14 días corridos.</p>
        <ol className="lp-etapas">
          <li><span className="lp-num">01</span><b className="lp-mono">Días 1–4</b><p>Calibración topográfica e integración de planos CAD/BIM.</p></li>
          <li><span className="lp-num">02</span><b className="lp-mono">Días 5–9</b><p>Texturizado PBR, iluminación diurna/nocturna y optimización a 72/90 FPS para Meta Quest.</p></li>
          <li><span className="lp-num">03</span><b className="lp-mono">Días 10–14</b><p>Interfaz espacial WebXR/Passthrough, deploy cloud y puesta a punto presencial en los visores.</p></li>
        </ol>
        <div className="lp-dos lp-tarjetas">
          <article className="lp-tarjeta">
            <p className="lp-etiqueta">Opción A</p>
            <h3>Prototipo Interactivo WebXR <small>Base Actual Calibrada</small></h3>
            <p className="lp-precio"><b>$450.000 ARS</b></p>
            <p>Adaptación de métricas de campaña, deploy cloud permanente, comparador Antes/Después y compatibilidad Meta Quest.</p>
          </article>
          <article className="lp-tarjeta lp-destacada">
            <p className="lp-etiqueta">Opción B · Recomendada</p>
            <h3>Proyecto Ejecutivo Completo + Integración CAD + Soporte Stand</h3>
            <p className="lp-precio"><b>$850.000 ARS</b></p>
            <p>
              Integración de planos arquitectónicos definitivos de la parada, entorno detallado, interfaz espacial Passthrough AR
              para el operativo en Av. Fascio y jornada de configuración/capacitación presencial con los visores.
            </p>
          </article>
        </div>
        <p className="lp-nota">50% de anticipo al iniciar y 50% contra entrega final. Incluye 2 rondas de ajustes técnicos.</p>
      </section>

      <footer className="lp-sec lp-clara lp-pie">
        <div>
          <h3>Lic. Sol Brenda Salas</h3>
          <p><i>Licenciada en Ciencia de Datos · Especialista en Inteligencia Artificial, Visión por Computadora &amp; Tecnologías Inmersivas XR</i></p>
          <p className="lp-links">
            <a href="https://github.com/solsalasdata-arch" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://www.linkedin.com/in/sol-salas-ds" target="_blank" rel="noreferrer">LinkedIn</a>
          </p>
        </div>
        <button className="lp-btn lp-btn-pral" onClick={onAbrirVisor}>Abrir Gemelo Digital 3D</button>
      </footer>
    </div>
  );
}
