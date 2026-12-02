import { lazy, Suspense, useCallback, useState } from 'react';
import { LandingPage } from './components/LandingPage';

// El visor 3D (Canvas, Three.js, WebXR) se descarga y se monta solo al entrar a `viewer`.
const Visor = lazy(() => import('./Visor'));

type Vista = 'landing' | 'viewer';

const vistaInicial = (): Vista => (new URLSearchParams(window.location.search).get('view') === '3d' ? 'viewer' : 'landing');

export default function App() {
  const [view, setView] = useState<Vista>(vistaInicial);
  const ir = useCallback((v: Vista) => {
    const url = new URL(window.location.href);
    if (v === 'viewer') url.searchParams.set('view', '3d');
    else url.searchParams.delete('view');
    url.hash = '';
    window.history.replaceState(null, '', url);
    setView(v);
  }, []);

  if (view === 'landing') return <LandingPage onAbrirVisor={() => ir('viewer')} />;
  return (
    <Suspense fallback={<div className="app" />}>
      <Visor onVolver={() => ir('landing')} />
    </Suspense>
  );
}
