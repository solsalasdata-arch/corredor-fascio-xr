import { useId, useState } from 'react';
import { propuestaConfig } from '../config/propuestaConfig';
import './comparacionEstatica.css';

const base = import.meta.env.BASE_URL;

export function ComparacionEstatica({ ficha = false }: { ficha?: boolean }) {
  const titulo = useId();
  const control = useId();
  const [propuesta, setPropuesta] = useState(50);
  return (
    <section className="comparacion-estatica" id="antes-despues" aria-labelledby={titulo}>
      <h2 id={titulo}>Antes y después</h2>
      <p className="comparacion-estatica-instruccion">Mové el deslizador para comparar la parada actual con el nodo educativo propuesto, sin abrir el visor 3D.</p>
      {ficha && <div className="comparacion-ficha">
        <p>Av. Fascio · Nodo Ascensor Urbano 2</p>
        <p>Propuesta de {propuestaConfig.nombreProponente}</p>
        <p>Renders comparativos del diseño. No representan una obra ejecutada.</p>
      </div>}
      <div className="comparacion-estatica-imagenes">
        <figure>
          <img src={base + 'img/campana/comparar-actual.webp'} alt="Render de la parada existente junto al Ascensor Urbano 2" loading={ficha ? 'eager' : 'lazy'} width={800} height={400} />
          {ficha && <figcaption>Hoy · Parada existente</figcaption>}
        </figure>
        <figure>
          <img src={base + 'img/campana/comparar-propuesta.webp'} alt="Render del mismo tramo con el refugio, la dársena y las nuevas veredas" loading={ficha ? 'eager' : 'lazy'} width={800} height={400}
            style={{ clipPath: `inset(0 0 0 ${100 - propuesta}%)` }} />
          {ficha && <figcaption>Propuesta · Nodo educativo</figcaption>}
        </figure>
        {propuesta > 0 && propuesta < 100 && <span aria-hidden="true" style={{ left: `${100 - propuesta}%` }} />}
      </div>
      <label className="comparacion-estatica-control" htmlFor={control}>Mostrar propuesta
        <input id={control} type="range" value={propuesta} min={0} max={100}
          aria-valuetext={`${100 - propuesta}% hoy, ${propuesta}% propuesta`}
          onChange={(e) => setPropuesta(e.currentTarget.valueAsNumber)} />
      </label>
      <div className="comparacion-estatica-grid">
        <article>
          <h3>Antes · Hoy</h3>
          <ul>{propuestaConfig.problemasEstadoActual.map(({ id, titulo, descripcion }) => (
            <li key={id}><strong>{titulo}:</strong> {descripcion}</li>
          ))}</ul>
        </article>
        <article>
          <h3>Después · Propuesta</h3>
          <ul>{propuestaConfig.beneficios.map(({ id, titulo, beneficio }) => (
            <li key={id}><strong>{titulo}:</strong> {beneficio}</li>
          ))}</ul>
        </article>
      </div>
      {!ficha && <a className="comparacion-ficha-enlace" href="?view=comparar">Abrir ficha para imprimir</a>}
    </section>
  );
}
