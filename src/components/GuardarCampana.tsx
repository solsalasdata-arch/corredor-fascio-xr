import { useState } from 'react';

async function guardarPresentacion() {
  const raiz = new URL(import.meta.env.BASE_URL, window.location.href);
  const registro = await navigator.serviceWorker.register(new URL('campana-offline.js', raiz));
  const worker = registro.installing ?? registro.waiting ?? registro.active;
  if (!worker) throw new Error('No se pudo registrar la presentación');
  await new Promise<void>((resolver, rechazar) => {
    const revisar = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        worker.removeEventListener('statechange', revisar);
        if (worker.state === 'activated') resolver();
        else rechazar(new Error('No se pudo guardar la presentación'));
      }
    };
    worker.addEventListener('statechange', revisar);
    revisar();
  });
}

export function GuardarCampana() {
  const [estado, setEstado] = useState<'inicial' | 'guardando' | 'guardada' | 'error'>('inicial');
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return null;

  async function guardar() {
    setEstado('guardando');
    try {
      await guardarPresentacion();
      setEstado('guardada');
    } catch {
      setEstado('error');
    }
  }

  const aviso = {
    inicial: '',
    guardando: 'Guardando presentación…',
    guardada: 'Presentación guardada. Podés abrir esta página, el comparador y la ficha sin conexión en este navegador. El 3D y la AR requieren conexión.',
    error: 'No pudimos guardar la presentación. Revisá tu conexión y reintentá.',
  }[estado];
  return (
    <>
      <button type="button" className="ed-boton-linea" disabled={estado === 'guardando'} onClick={() => void guardar()}>
        Guardar presentación sin conexión
      </button>
      <span role="status">{aviso}</span>
    </>
  );
}
