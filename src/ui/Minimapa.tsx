import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { T, CALLES, bordes, MEDIO_LARGO, NOMBRE_AVENIDA } from '../config/trazado';
import { PLAZA_ASCENSOR } from '../three/escena/AscensorUrbano';
import { CRUCES_FASCIO } from '../three/modulos/Accesibilidad';
import { poseCamara } from '../three/PoseCamara';

const Z0 = -34, Z1 = 40;

/** Planta CAD del tramo real: Av. Senador Pérez – Gral. Lamadrid – Balcarce (norte arriba). */
export function Minimapa() {
  const [grande, setGrande] = useState(false);
  return (
    <>
      <Plano onClick={() => setGrande(true)} />
      {grande && createPortal(<div className="minimapa-fondo" onClick={() => setGrande(false)}><Plano grande /></div>, document.body)}
    </>
  );
}

function Plano({ grande = false, onClick }: { grande?: boolean; onClick?: () => void }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 150);
    return () => clearInterval(id);
  }, []);
  const H = T.medioAnchoCalzada, F = T.lineaFachada, L = MEDIO_LARGO;
  const P = PLAZA_ASCENSOR;
  const cx = Math.max(-L, Math.min(L, poseCamara.x)), cz = Math.max(Z0, Math.min(Z1, poseCamara.z));
  return (
    <svg className={grande ? 'minimapa minimapa-grande' : 'minimapa'} onClick={onClick} role="button" viewBox={`${-L} ${Z0} ${2 * L} ${Z1 - Z0}`} preserveAspectRatio="xMidYMid meet" aria-label="Planta del tramo (clic para ampliar)">
      <rect x={-L} y={Z0} width={2 * L} height={Z1 - Z0} fill="#0d1620" />
      <rect x={-L} y={Z0} width={2 * L} height={-F - Z0} fill="#2c4a2a" />
      <text x={-L + 4} y={Z0 + 7} className="mm-zona">BARRANCA · PARQUE XIBI XIBI (sin edificación)</text>
      <rect x={-L} y={F} width={2 * L} height={Z1 - F} fill="#3a4350" />
      <rect x={-L} y={-H} width={2 * L} height={2 * H} fill="#1c232c" />
      <rect x={-L} y={-F} width={2 * L} height={F - H} fill="#56606b" />
      <rect x={-L} y={H} width={2 * L} height={F - H} fill="#56606b" />
      {CALLES.map((c) => {
        const [a] = bordes(c);
        return (
          <g key={c.id}>
            <rect x={a} y={c.cruza ? Z0 : H} width={c.ancho} height={c.cruza ? Z1 - Z0 : Z1 - H} fill="#1c232c" />
            <text className="mm-calle" transform={`translate(${c.x + 1.6} ${Z1 - 3}) rotate(-90)`}>{c.nombre.replace('AV. ', 'Av. ')}</text>
          </g>
        );
      })}
      {CRUCES_FASCIO.map((c) => (
        <rect key={c.calle} x={c.x0} y={-H} width={c.x1 - c.x0} height={2 * H} fill={grande ? 'url(#cebra-g)' : 'url(#cebra)'} />
      ))}
      <defs>
        <pattern id={grande ? 'cebra-g' : 'cebra'} width="4" height="1.6" patternUnits="userSpaceOnUse">
          <rect width="4" height="0.8" fill="#e8eef4" />
        </pattern>
      </defs>
      <rect x={P.x0} y={P.z0} width={P.x1 - P.x0} height={P.z1 - P.z0} fill="#c9c5bd" />
      <rect x={P.x0 + 13} y={P.z0 - 10} width={4.6} height={4.2} fill="#a4402c" />
      <text x={P.x1 + 2} y={P.z0 + 5} className="mm-hito">ASCENSOR URBANO 2</text>
      <text x={-L + 30} y={1.8} className="mm-av">◄ {NOMBRE_AVENIDA} · sentido único</text>
      {[T.paradaX, T.paradaSecundariaX].map((x, i) => (
        <rect key={x} x={x - 3.6} y={-F + 0.4} width={7.2} height={2.6} fill={i ? '#f4b400aa' : '#f4b400'} />
      ))}
      {[T.paradaX + 6.5 - 9, T.paradaSecundariaX + 6.5 - 9].map((x) => <rect key={'d' + x} x={x} y={-H + 0.2} width={18} height={2.2} fill="#c0392b" stroke="#f4b400" strokeWidth={0.4} />)}
      <text x={T.paradaX - 4} y={-F - 2} className="mm-hito">Nodo educativo</text>
      <text x={T.paradaSecundariaX - 4} y={-F - 2} className="mm-hito">Parada apoyo</text>
      <g transform={`translate(${cx} ${cz})`}>
        <line x1={0} y1={0} x2={poseCamara.dx * 9} y2={poseCamara.dz * 9} stroke="#00e5ff" strokeWidth={1.2} />
        <circle r={2.4} fill="#00e5ff" stroke="#fff" strokeWidth={0.6} />
      </g>
      <text x={L - 8} y={Z0 + 7} className="mm-norte">N ▲</text>
    </svg>
  );
}
