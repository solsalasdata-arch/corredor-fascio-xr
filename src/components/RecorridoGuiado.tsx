import { enlaceVista } from '../config/enlaceVista';
import { propuestaConfig } from '../config/propuestaConfig';
import './recorridoGuiado.css';

const paradas = [
  {
    vista: 'ascensor', imagen: 'ascensor', ancho: 1200, alto: 675,
    titulo: 'Del ascensor al colectivo',
    alt: 'Explanada del ascensor, pórtico y cruce hacia la parada',
    relato: 'Empezá en Lamadrid. La propuesta conecta la salida del Ascensor Urbano 2 con la parada y el corredor escolar mediante un itinerario peatonal señalizado.',
    problema: 'vereda-angosta', beneficio: 'conectividad',
  },
  {
    vista: 'refugio', imagen: 'parada', ancho: 1600, alto: 1122,
    titulo: 'Esperar y subir con lugar',
    alt: 'Vista peatonal del refugio, el banco y la dársena demarcada',
    relato: 'Seguí hasta la vereda norte. La espera pasa de un poste junto al cordón a un refugio con asiento y espacio reservado para silla de ruedas.',
    problema: 'parada-sin-refugio', beneficio: 'refugio-darsena',
  },
  {
    vista: 'nodo', imagen: 'aerea', ancho: 1200, alto: 675,
    titulo: 'Ver cómo encajan las piezas',
    alt: 'Vista aérea del nodo con la cubierta del refugio y el corredor',
    relato: 'Terminá con una vista aérea para ubicar el refugio dentro del corredor. La cubierta proyectada incorpora paneles solares para alimentar el equipamiento de la parada.',
    problema: 'iluminacion-escasa', beneficio: 'sustentabilidad',
  },
];

export function RecorridoGuiado() {
  return (
    <section className="recorrido-guiado" aria-labelledby="titulo-recorrido-guiado">
      <h2 id="titulo-recorrido-guiado">El nodo en tres paradas</h2>
      <p>Seguí el trayecto de un estudiante, desde la salida del ascensor hasta la espera del colectivo. Las imágenes y medidas corresponden al diseño propuesto, no a una obra ejecutada.</p>
      <ol className="recorrido-guiado-lista">
        {paradas.map((parada, i) => {
          const problema = propuestaConfig.problemasEstadoActual.find(({ id }) => id === parada.problema);
          const beneficio = propuestaConfig.beneficios.find(({ id }) => id === parada.beneficio);
          return (
            <li key={parada.vista}>
              <img src={`${import.meta.env.BASE_URL}img/campana/${parada.imagen}.webp`} alt={parada.alt} width={parada.ancho} height={parada.alto} loading="lazy" />
              <div className="recorrido-guiado-texto">
                <span className="recorrido-guiado-numero">Parada {i + 1} de {paradas.length}</span>
                <h3>{parada.titulo}</h3>
                <p>{parada.relato}</p>
                {problema && beneficio && (
                  <details>
                    <summary>Qué cambia en esta parada</summary>
                    <p><strong>Hoy:</strong> {problema.descripcion}</p>
                    <p><strong>Propuesta:</strong> {beneficio.beneficio}</p>
                  </details>
                )}
                <a href={enlaceVista(parada.vista)} aria-label={`Ver en 3D: ${parada.titulo}`}>Ver esta parada en 3D ↗</a>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
