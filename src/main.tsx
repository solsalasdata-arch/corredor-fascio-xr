import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { LandingPage } from './components/LandingPage';

// Edición COMERCIAL: landing con catálogo de visores, calculadora y honorarios.
createRoot(document.getElementById('root')!).render(<App Landing={LandingPage} />);
