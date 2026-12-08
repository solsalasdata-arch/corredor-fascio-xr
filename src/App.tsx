import { lazy, Suspense, useCallback, useState } from 'react';
import { LandingPage } from './components/LandingPage';

// El visor 3D (Canvas, Three.js, WebXR) se descarga y se monta solo al entrar a `viewer`.
const Visor = lazy(() => import('./Visor'));
// Herramienta interna para generar los GLB de la AR en celular (`npm run exportar-ar`); no va al build.
const ExportarAR = import.meta.env.DEV ? lazy(() => import('./ar/ExportarAR')) : null;

type Vista = 'landing' | 'viewer';

const vistaInicial = (): Vista => (new URLSearchParams(window.location.search).get('view') === '3d' ? 'viewer' : 'landing');

export default function App() {
  const [view, setView] = useState<Vista>(vistaInicial);
  const [stand, setStand] = useState(() => new URLSearchParams(window.location.search).get('modo') === 'stand');
  const ir = useCallback((v: Vista, modoStand = false) => {
    const url = new URL(window.location.href);
    if (v === 'viewer') url.searchParams.set('view', '3d');
    else url.searchParams.delete('view');
    if (v === 'viewer' && modoStand) url.searchParams.set('modo', 'stand');
    else url.searchParams.delete('modo');
    url.hash = '';
    window.history.replaceState(null, '', url);
    setStand(modoStand);
    setView(v);
  }, []);

  if (ExportarAR && new URLSearchParams(window.location.search).get('view') === 'exportar-ar') return <Suspense fallback={null}><ExportarAR /></Suspense>;
  if (view === 'landing') return <LandingPage onAbrirVisor={(modoStand) => ir('viewer', modoStand)} />;
  return (
    <Suspense fallback={<div className="app" />}>
      <Visor stand={stand} onVolver={() => ir('landing')} />
    </Suspense>
  );
}
