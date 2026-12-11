import { propuestaConfig } from '../config/propuestaConfig';
import './comparacionEstatica.css';

const base = import.meta.env.BASE_URL;

export function ComparacionEstatica() {
  return (
    <section className="comparacion-estatica" id="antes-despues" aria-labelledby="titulo-antes-despues">
      <h2 id="titulo-antes-despues">Antes y después</h2>
      <p>Compará la parada actual y el nodo educativo propuesto sin abrir el visor 3D.</p>
      <div className="comparacion-estatica-grid">
        <article>
          <h3>Antes · Hoy</h3>
          <img src={base + 'img/campana/comparar-actual.webp'} alt="Render de la parada existente junto al Ascensor Urbano 2" loading="lazy" width={800} height={400} />
          <ul>{propuestaConfig.problemasEstadoActual.map(({ id, titulo, descripcion }) => (
            <li key={id}><strong>{titulo}:</strong> {descripcion}</li>
          ))}</ul>
        </article>
        <article>
          <h3>Después · Propuesta</h3>
          <img src={base + 'img/campana/comparar-propuesta.webp'} alt="Render del mismo tramo con el refugio, la dársena y las nuevas veredas" loading="lazy" width={800} height={400} />
          <ul>{propuestaConfig.beneficios.map(({ id, titulo, beneficio }) => (
            <li key={id}><strong>{titulo}:</strong> {beneficio}</li>
          ))}</ul>
        </article>
      </div>
    </section>
  );
}
