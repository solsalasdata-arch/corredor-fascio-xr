import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { LandingCampana } from './components/LandingCampana';

// Edición PÚBLICA de campaña: misma experiencia 3D, landing sin precios (ver vite.config.ts → modo `campana`).
createRoot(document.getElementById('root')!).render(<App Landing={LandingCampana} />);
