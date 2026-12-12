import { Component, type ReactNode } from 'react';
import { ComparacionEstatica } from './ComparacionEstatica';
import { ErrorCargaVisor } from './ErrorCargaVisor';
import './estadoVisor.css';

export function CargandoVisor() {
  return <main className="estado-visor"><p role="status">Cargando el visor 3D…</p></main>;
}

export function VistaSin3D({ onVolver, onReintentar }: { onVolver: () => void; onReintentar?: () => void }) {
  return (
    <main className="estado-visor estado-visor-imprimible">
      <div className="estado-visor-controles">
        {onReintentar && <p role="alert">No pudimos abrir el recorrido 3D. Podés reintentar o comparar las imágenes más abajo.</p>}
        {onReintentar && <button type="button" onClick={onReintentar}>Reintentar 3D</button>}
        <button type="button" onClick={onVolver}>Volver a la presentación</button>
        <button type="button" onClick={() => window.print()}>Imprimir / guardar PDF</button>
      </div>
      <ComparacionEstatica ficha />
    </main>
  );
}

type Props = { children: ReactNode; onVolver: () => void };
type Estado = { fallo: boolean; recargar: boolean };

export class LimiteVisor extends Component<Props, Estado> {
  state: Estado = { fallo: false, recargar: false };

  static getDerivedStateFromError(error: unknown): Estado {
    return { fallo: true, recargar: error instanceof ErrorCargaVisor };
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return <VistaSin3D onVolver={this.props.onVolver} onReintentar={() => {
      if (this.state.recargar) window.location.reload();
      else this.setState({ fallo: false, recargar: false });
    }} />;
  }
}
