import type { ReactNode } from 'react';

/*
 * Piezas compartidas entre la landing comercial (LandingPage) y la landing pública de campaña
 * (LandingCampana). Este módulo NO debe importar nada con precios, honorarios ni cotizaciones:
 * la edición de campaña lo incluye en su bundle.
 */

export function Encabezado({ indice, titulo, children }: { indice: string; titulo: ReactNode; children?: ReactNode }) {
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

/** Marca gráfica (isotipo de planta) de la barra de navegación. */
export function Isotipo() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M2.5 15.5h19M8.5 2.5v19M8.5 9h13" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
