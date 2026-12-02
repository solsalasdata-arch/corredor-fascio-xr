import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { propuestaConfig } from '../config/propuestaConfig';
import { useEscena } from '../store/useEscena';

function nombreArchivo() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `render-fascio-lamadrid-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`;
}

/** Sube temporalmente la resolución, espera a que el postproceso se ajuste y descarga el cuadro. */
function Capturador({ alTerminar }: { alTerminar: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);
  const dprPrevio = useRef(gl.getPixelRatio());
  const cuadros = useRef(0);
  const listo = useRef(false);
  useEffect(() => {
    const objetivo = Math.min(4, Math.max(1, propuestaConfig.escena.anchoCapturaPx / size.width));
    setDpr(objetivo);
    const previo = dprPrevio.current;
    return () => setDpr(previo);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Prioridad 2: corre después del render del EffectComposer (prioridad 1) en el mismo cuadro.
  useFrame(() => {
    const st = useEscena.getState();
    const sinComposer = st.vistaTecnica || st.enXR;
    if (sinComposer) gl.render(scene, camera);
    cuadros.current++;
    if (listo.current || cuadros.current < 4) return;
    listo.current = true;
    const url = gl.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo();
    document.body.appendChild(a);
    a.click();
    a.remove();
    alTerminar();
  }, 2);
  return null;
}

/** Escucha los pedidos de "Capturar Render PNG". */
export function Captura() {
  const n = useEscena((s) => s.capturaN);
  const [activa, setActiva] = useState(false);
  useEffect(() => { if (n > 0) setActiva(true); }, [n]);
  return activa ? <Capturador key={n} alTerminar={() => setActiva(false)} /> : null;
}
