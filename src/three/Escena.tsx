import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { XR, createXRStore } from '@react-three/xr';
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

export const xrStore = createXRStore({
  emulate: false,
  offerSession: false,
  foveation: 0.5,
  controller: { teleportPointer: false },
  hand: { teleportPointer: false },
});

/** Escena 3D completa del corredor Av. Fascio. */
export function Escena() {
  const estado = useEscena((s) => s.estado);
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
          <Calle />
          <Fachadas />
          <Trafico />
          <AscensorUrbano />
          {muestraActual(estado) && <EstadoActual />}
          {muestraPropuesta(estado) && <PropuestaRemodelada />}
          <Hotspots />
          <Comparador />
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
