import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { XR } from '@react-three/xr';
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
import { Comparador } from './Comparador';
import { VistaTecnica } from './VistaTecnica';
import { PostEfectos } from './PostEfectos';
import { ControlesCamara } from './navegacion/ControlesCamara';
import { OrigenXR } from './xr/OrigenXR';

export { xrStore };

/** Escena 3D completa del corredor Av. Fascio. */
export function Escena() {
  const estado = useEscena((s) => s.estado);
  // Realidad mixta (passthrough): solo se dibujan la parada y el Ascensor sobre la calle real.
  const ar = useEscena((s) => s.enAR);
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ position: [-18, 9.5, -7.5], fov: 55, near: 0.1, far: 1200 }}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; }}
      onPointerMissed={() => useEscena.getState().setHotspot(null)}
    >
      <XR store={xrStore}>
        <Suspense fallback={null}>
          <Entorno />
          {!ar && <Calle />}
          {!ar && <Fachadas />}
          {!ar && <Trafico />}
          <AscensorUrbano soloNodo={ar} />
          {muestraActual(estado) && <EstadoActual />}
          {muestraPropuesta(estado) && <PropuestaRemodelada />}
          <Hotspots />
          {!ar && <Comparador />}
          <VistaTecnica />
          <PostEfectos />
          <Captura />
        <PoseCamara />
        </Suspense>
        <ControlesCamara />
        <OrigenXR />
      </XR>
    </Canvas>
  );
}
