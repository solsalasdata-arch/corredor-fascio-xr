import { useState } from 'react';
import './landing.css';

/** Precios de referencia (editables). */
const VISORES = {
  q3s: { nombre: 'Meta Quest 3S (128 GB)', usd: 350, ars: 920_000 },
  q3: { nombre: 'Meta Quest 3 (512 GB)', usd: 600, ars: 1_490_000 },
};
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
  const [q3s, setQ3s] = useState(3);
  const [q3, setQ3] = useState(1);
  const [kit, setKit] = useState<Record<ClaveKit, boolean>>({ fundas: false, correas: false, router: false });
  const visores = q3s + q3;
  const subV = { usd: q3s * VISORES.q3s.usd + q3 * VISORES.q3.usd, ars: q3s * VISORES.q3s.ars + q3 * VISORES.q3.ars };
  const subA = (Object.keys(KIT) as ClaveKit[]).reduce(
    (t, k) => {
      if (!kit[k]) return t;
      const n = KIT[k].porVisor ? visores : 1;
      return { usd: t.usd + n * KIT[k].usd, ars: t.ars + n * KIT[k].ars };
    },
    { usd: 0, ars: 0 },
  );
  const preset = () => { setQ3s(3); setQ3(1); setKit({ fundas: true, correas: true, router: true }); };

  return (
    <div className="lp-calc">
      <div className="lp-calc-controles">
        {([['q3s', q3s, setQ3s], ['q3', q3, setQ3]] as const).map(([k, v, set]) => (
          <div className="lp-calc-fila" key={k}>
            <div>
              <strong>{VISORES[k].nombre}</strong>
              <span className="lp-mono">{usd(VISORES[k].usd)} / {ars(VISORES[k].ars)} por unidad</span>
            </div>
            <Contador etiqueta={VISORES[k].nombre} valor={v} onChange={set} />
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
          <a href="#visores">Visores Meta</a>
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
        <h2>Meta Quest: autónomos, <em>sin PC ni cables</em>.</h2>
        <p className="lp-bajada">
          Los visores Meta Quest con chip Snapdragon XR2 Gen 2 procesan la escena en el propio casco: no necesitan computadora
          ni cables, y sus cámaras permiten Realidad Mixta (<i>Passthrough</i> a color) para usarlos en la vía pública.
        </p>
        <div className="lp-dos lp-tarjetas">
          <article className="lp-tarjeta">
            <p className="lp-etiqueta">Flota de Atención a Pasajeros</p>
            <h3>Meta Quest 3S <small>128 GB</small></h3>
            <p>Ideal para adquirir en cantidad para la estación de Av. Fascio.</p>
            <p className="lp-precio"><b>$350 USD</b> / <b>$920.000 ARS</b> <span>por unidad · precio de referencia</span></p>
          </article>
          <article className="lp-tarjeta lp-destacada">
            <p className="lp-etiqueta">Visor Principal · Autoridades, Prensa y Arquitectos</p>
            <h3>Meta Quest 3 <small>512 GB</small></h3>
            <p>Máxima nitidez para revisar detalles constructivos y para las demostraciones a autoridades y prensa.</p>
            <p className="lp-precio"><b>$600 USD</b> / <b>$1.490.000 ARS</b> <span>por unidad · precio de referencia</span></p>
          </article>
        </div>
        <div className="lp-tabla-scroll">
          <table className="lp-tabla">
            <thead><tr><th></th><th>Meta Quest 3S (128 GB)</th><th>Meta Quest 3 (512 GB)</th></tr></thead>
            <tbody>
              <tr><th>Uso sugerido</th><td>Flota de atención a pasajeros</td><td>Autoridades, prensa y arquitectos</td></tr>
              <tr><th>Lentes</th><td>Fresnel</td><td>Pancake ultra-nítidas</td></tr>
              <tr><th>Resolución por ojo</th><td className="lp-mono">1.832 × 1.920 px</td><td className="lp-mono">2.064 × 2.208 px</td></tr>
              <tr><th>Campo visual</th><td className="lp-mono">96°</td><td className="lp-mono">110°</td></tr>
              <tr><th>Realidad Mixta</th><td>Passthrough RGB a color + Hand Tracking</td><td>Passthrough RGB + sensor de profundidad 3D</td></tr>
              <tr><th>Autonomía</th><td className="lp-mono">~2,5 hs</td><td className="lp-mono">~2,2 hs</td></tr>
              <tr><th>Precio de referencia</th><td className="lp-mono">$350 USD / $920.000 ARS</td><td className="lp-mono">$600 USD / $1.490.000 ARS</td></tr>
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
