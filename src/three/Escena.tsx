import { Suspense, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { XR } from '@react-three/xr';
import { Euler, Matrix4, Vector3 } from 'three';
import { xrStore } from './xr/xrStore';
import { muestraActual, muestraPropuesta, useEscena } from '../store/useEscena';
import { Entorno } from './escena/Entorno';
import { Calle } from './escena/Calle';
import { Fachadas } from './escena/Fachadas';
import { Trafico } from './escena/Trafico';
import { AscensorUrbano } from './escena/AscensorUrbano';
import { Captura } from './Captura';
import { PoseCamara } from './PoseCamara';
import { EstadoActual } from './estados/EstadoActual';
import { PropuestaRemodelada } from './estados/PropuestaRemodelada';
import { Hotspots } from './Hotspots';
import { Guia } from './escena/Guia';
import { Comparador } from './Comparador';
import { VistaTecnica } from './VistaTecnica';
import { PostEfectos } from './PostEfectos';
import { ControlesCamara } from './navegacion/ControlesCamara';
import { VISTA_INICIAL } from './navegacion/waypoints';
import { OrigenXR } from './xr/OrigenXR';
import { PanelSimulador } from './xr/PanelSimulador';
import { esMovil } from './util/dispositivo';

function VigilarWebGL() {
  const canvas = useThree((s) => s.gl.domElement);
  const [perdido, setPerdido] = useState(false);
  useEffect(() => {
    const perder = () => setPerdido(true);
    canvas.addEventListener('webglcontextlost', perder);
    return () => canvas.removeEventListener('webglcontextlost', perder);
  }, [canvas]);
  if (perdido) throw new Error('Se perdió el contexto WebGL');
  return null;
}

/** Escena 3D completa del corredor Av. Fascio. */
export function Escena() {
  const [camaraInicial] = useState(() => {
    const { modoNav, waypoint } = useEscena.getState();
    const lentes = { fov: 55, near: 0.1, far: 1200 };
    if (modoNav !== 'orbital' || waypoint) {
      return { ...lentes, position: [-18, 9.5, -7.5] as const };
    }
    const { pos, objetivo } = VISTA_INICIAL;
    const rotation = new Euler().setFromRotationMatrix(new Matrix4().lookAt(pos, objetivo, new Vector3(0, 1, 0)));
    return { ...lentes, position: pos.toArray(), rotation };
  });
  const estado = useEscena((s) => s.estado);
  // Realidad mixta (passthrough): solo se dibujan la parada y el Ascensor sobre la calle real.
  const ar = useEscena((s) => s.enAR);
  const sim = useEscena((s) => s.simVR && !s.enXR);
  // Passthrough simulado: la calle del Estado Actual hace de «mundo real» y la parada nueva se superpone.
  const simAR = useEscena((s) => s.simVR && s.simAR && !s.enXR);
  const reducida = useEscena((s) => s.calidadReducida && !s.modoRender && !s.enXR);
  return (
    <Canvas
      shadows={reducida ? false : 'percentage'}
      dpr={reducida ? 1 : [1, esMovil ? 1.5 : 1.75]}
      camera={camaraInicial}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.domElement.tabIndex = -1;
        gl.domElement.setAttribute('aria-label', 'Visor 3D. En modo peatón, caminá con WASD o las flechas.');
      }}
      onPointerMissed={() => useEscena.getState().setHotspot(null)}
      fallback={<a href="?view=comparar">Tu navegador no puede mostrar el visor. Ver antes y después.</a>}
    >
      <VigilarWebGL />
      <XR store={xrStore}>
        <Suspense fallback={null}>
          <Entorno />
          {!ar && <Calle />}
          {!ar && <Fachadas />}
          {!ar && <Trafico />}
          <AscensorUrbano soloNodo={ar} />
          {(muestraActual(estado) || simAR) && <EstadoActual sinNodo={simAR && estado === 'propuesta'} />}
          {muestraPropuesta(estado) && <PropuestaRemodelada />}
          {!sim && <Hotspots />}
          <Guia />
          {!ar && <Comparador />}
          <VistaTecnica />
          <PostEfectos reducida={reducida} />
          <Captura />
        <PoseCamara />
        </Suspense>
        <ControlesCamara />
        {sim && <PanelSimulador />}
        <OrigenXR />
      </XR>
    </Canvas>
  );
}
