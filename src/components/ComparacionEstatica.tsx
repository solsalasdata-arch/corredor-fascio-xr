import { useId, useState } from 'react';
import { propuestaConfig } from '../config/propuestaConfig';
import './comparacionEstatica.css';

const base = import.meta.env.BASE_URL;

export function ComparacionEstatica() {
  const titulo = useId();
  const control = useId();
  const [propuesta, setPropuesta] = useState(50);
  return (
    <section className="comparacion-estatica" id="antes-despues" aria-labelledby={titulo}>
      <h2 id={titulo}>Antes y después</h2>
      <p>Mové el deslizador para comparar la parada actual con el nodo educativo propuesto, sin abrir el visor 3D.</p>
      <div className="comparacion-estatica-imagenes">
        <img src={base + 'img/campana/comparar-actual.webp'} alt="Render de la parada existente junto al Ascensor Urbano 2" loading="lazy" width={800} height={400} />
        <img src={base + 'img/campana/comparar-propuesta.webp'} alt="Render del mismo tramo con el refugio, la dársena y las nuevas veredas" loading="lazy" width={800} height={400}
          style={{ clipPath: `inset(0 0 0 ${100 - propuesta}%)` }} />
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
    </section>
  );
}
