import { useEffect, useState } from 'react';
import { propuestaConfig as cfg } from '../config/propuestaConfig';
import './landing.css';
import { ANGULOS, Encabezado, Isotipo, useRevelado } from './landingComun';

/*
 * Landing PÚBLICA de campaña (edición `campana`).
 * Sin catálogo de visores con precios, sin calculadora de inversión, sin honorarios y sin cotización del dólar:
 * solo la propuesta para el vecino y la entrada al recorrido 3D.
 * No importar nada de `LandingPage.tsx` (la landing comercial) desde acá.
 */

export function LandingCampana({ onAbrirVisor }: { onAbrirVisor: (stand?: boolean) => void }) {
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
  // Rotación automática de los renders de portada (se detiene si la persona elige un ángulo).
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => setAngulo((a) => (a + 1) % ANGULOS.length), 6000);
    return () => window.clearInterval(t);
  }, [auto]);

  return (
    <div className="lp" ref={raiz}>
      <nav className={`lp-nav ${arriba ? 'lp-nav-clara' : ''}`}>
        <a className="lp-marca" href="#inicio">
          <Isotipo />
          <span className="lp-marca-txt">{cfg.candidato.toUpperCase()} · AV. FASCIO</span>
        </a>
        <div className="lp-anclas">
          <a href="#hoy"><i>01</i> Hoy</a>
          <a href="#propuesta"><i>02</i> Propuesta</a>
          <a href="#recorrer"><i>03</i> Recorrela</a>
        </div>
        <button className="lp-btn lp-btn-pral lp-btn-chico" onClick={() => onAbrirVisor()}>VER EN 3D ↗</button>
      </nav>

      <header className="lp-hero lp-stand" id="inicio">
        {ANGULOS.map((a, i) => (
          <img key={a.id} className={`lp-hero-fondo ${i === angulo ? 'lp-activo' : ''}`} src={a.img} alt="" aria-hidden="true" loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
        <div className="lp-hero-velo" aria-hidden="true" />
        <div className="lp-stand-grilla">
          <div className="lp-stand-texto">
            <p className="lp-stand-badges lp-rev">
              <span className="lp-chip lp-chip-vivo"><i />PROPUESTA {cfg.candidato.toUpperCase()}</span>
              <span className="lp-chip">{cfg.eslogan.toUpperCase()}</span>
            </p>
            <h1 className="lp-rev">Una nueva <em>Avenida Fascio</em> para quienes la caminan todos los días.</h1>
            <p className="lp-hero-bajada lp-rev">
              Un Nodo de Transporte Educativo junto al Ascensor Urbano 2: parada con refugio, dársena exclusiva para colectivos,
              seguridad las 24 horas y veredas accesibles. Recorrelo en 3D desde el celular, la computadora o un visor de realidad virtual.
            </p>
            <div className="lp-ctas lp-rev">
              <button className="lp-btn lp-btn-pral" onClick={() => onAbrirVisor(true)}>Ver el antes y después en 3D →</button>
              <a className="lp-btn lp-btn-linea" href="./ar/">Verla sobre tu mesa (AR) ↗</a>
              <a className="lp-btn lp-btn-linea" href="#propuesta">Conocer la propuesta ↓</a>
            </div>
          </div>
          <div className="lp-stand-panel lp-rev">
            <div className="lp-stand-cabecera">
              <span><i />ASÍ SE VERÍA</span>
              <span className="lp-mono">{ANGULOS[angulo].n} / 0{ANGULOS.length}</span>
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
            <div className="lp-stand-tabs" role="tablist" aria-label="Vistas de la propuesta">
              {ANGULOS.map((a, i) => (
                <button key={a.id} role="tab" aria-selected={i === angulo} className={i === angulo ? 'lp-activo' : ''} onClick={() => { setAuto(false); setAngulo(i); }}>
                  <span className="lp-mono">{a.n}</span>{a.titulo}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lp-meta">
          <span>SAN SALVADOR DE JUJUY · AV. GDOR. J. M. FASCIO</span>
          <span className="lp-mono">RENDERS DEL MODELO 3D</span>
          <span>PROPUESTA {cfg.candidato.toUpperCase()}</span>
        </div>
      </header>

      <div className="lp-sec lp-marfil lp-banda-specs">
        <ul className="lp-specs lp-rev">
          <li><b>18 m</b><span>Dársena exclusiva para colectivos</span></li>
          <li><b>10 m</b><span>Del Ascensor Urbano 2</span></li>
          <li><b>24 hs</b><span>Tótem de seguridad</span></li>
          <li><b>100%</b><span>Accesible</span></li>
        </ul>
      </div>

      <section className="lp-sec" id="hoy">
        <Encabezado indice="01 / CÓMO ESTÁ HOY" titulo={<>Una parada que <em>no está a la altura</em> de quienes la usan.</>} />
        <div className="lp-tarjetas">
          {cfg.problemasEstadoActual.map((p, i) => (
            <article key={p.id} className="lp-rev lp-tarjeta-problema">
              <p className="lp-micro">{String(i + 1).padStart(2, '0')}</p>
              <h3>{p.titulo}</h3>
              <p>{p.descripcion}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-sec lp-oscura" id="propuesta">
        <Encabezado indice="02 / LA PROPUESTA" titulo={<>Un nodo de transporte pensado para <em>estudiantes y vecinos</em>.</>} />
        <div className="lp-tarjetas">
          {cfg.beneficios.map((b, i) => (
            <article key={b.id} className="lp-rev">
              <p className="lp-micro">{String(i + 1).padStart(2, '0')}</p>
              <h3>{b.titulo}</h3>
              <p className="lp-tarjeta-bajada">{b.beneficio}</p>
              <ul>{b.detalles.map((d) => <li key={d}>{d}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-sec lp-marfil" id="recorrer">
        <Encabezado indice="03 / RECORRELA" titulo={<>Caminá la propuesta <em>antes de que exista</em>.</>} />
        <div className="lp-grilla lp-impacto">
          <article className="lp-rev">
            <p className="lp-micro">03.A</p>
            <h3>Desde tu celular o computadora</h3>
            <p>
              Abrí el modelo 3D, compará el estado actual con la propuesta y recorré la vereda a la altura de tus ojos,
              como si estuvieras esperando el colectivo.
            </p>
          </article>
          <article className="lp-rev">
            <p className="lp-micro">03.B</p>
            <h3>En la calle, con visor de realidad mixta</h3>
            <p>
              En los puntos de encuentro sobre Av. Fascio vas a poder ponerte un visor y ver el nuevo refugio superpuesto
              sobre la vereda real, alternando entre <i>hoy</i> y <i>mañana</i>.
            </p>
          </article>
        </div>
        <div className="lp-ctas lp-ctas-izq lp-rev">
          <button className="lp-btn lp-btn-pral" onClick={() => onAbrirVisor()}>Abrir el modelo 3D →</button>
          <button className="lp-btn lp-btn-linea" onClick={() => onAbrirVisor(true)}>Recorrido automático</button>
        </div>
      </section>

      <footer className="lp-sec lp-oscura lp-pie" id="contacto">
        <div className="lp-grilla">
          <div className="lp-pie-firma">
            <p className="lp-micro">{cfg.eslogan}</p>
            <h3>{cfg.candidato}</h3>
            <p><i>{cfg.ubicacion}</i></p>
            <p className="lp-creditos">Modelo 3D y experiencia XR: {cfg.autor}. Las medidas son aproximadas y no reemplazan un relevamiento topográfico.</p>
          </div>
          <button className="lp-btn lp-btn-pral lp-pie-cta" onClick={() => onAbrirVisor()}>Ver la propuesta en 3D →</button>
        </div>
      </footer>
    </div>
  );
}
