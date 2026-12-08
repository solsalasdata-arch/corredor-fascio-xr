import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { XR } from '@react-three/xr';
import { xrStore } from './xr/xrStore';
import { muestraActual, muestraPropuesta, useEscena } from '../store/useEscena';
import { Entorno } from './escena/Entorno';
import { Calle } from './escena/Calle';
import { Fachadas } from './escena/Fachadas';
import { Trafico } from './escena/Trafico';
import { Tendido } from './escena/Tendido';
import { AscensorUrbano } from './escena/AscensorUrbano';
import { Captura } from './Captura';
import { PoseCamara } from './PoseCamara';
import { FovAdaptable, FOV_BASE } from './FovAdaptable';
import { EstadoActual } from './estados/EstadoActual';
import { PropuestaRemodelada } from './estados/PropuestaRemodelada';
import { Hotspots } from './Hotspots';
import { Comparador } from './Comparador';
import { VistaTecnica } from './VistaTecnica';
import { PostEfectos } from './PostEfectos';
import { ControlesCamara } from './navegacion/ControlesCamara';
import { OrigenXR } from './xr/OrigenXR';
import { PanelSimulador } from './xr/PanelSimulador';
import { esMovil } from './util/dispositivo';
import { Escaneo } from './escaneo/Escaneo';
import { hayEscaneo } from './escaneo/escaneo';

export { xrStore };

/** Escena 3D completa del corredor Av. Fascio. */
export function Escena() {
  const estado = useEscena((s) => s.estado);
  // Realidad mixta (passthrough): solo se dibujan la parada y el Ascensor sobre la calle real.
  const ar = useEscena((s) => s.enAR);
  const sim = useEscena((s) => s.simVR && !s.enXR);
  // Passthrough simulado: la calle del Estado Actual hace de «mundo real» y la parada nueva se superpone.
  const simAR = useEscena((s) => s.simVR && s.simAR && !s.enXR);
  // Calle real: el escaneo fotográfico reemplaza la calle modelada; la propuesta se monta encima
  const pideReal = useEscena((s) => s.calleReal) && hayEscaneo() && !ar;
  // la calle modelada sigue visible mientras el escaneo carga (y vuelve si falla)
  const real = useEscena((s) => s.estadoEscaneo === 'listo') && pideReal;
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, esMovil ? 1.5 : 1.75]}
      camera={{ position: [-18, 9.5, -7.5], fov: FOV_BASE, near: 0.1, far: 1200 }}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; }}
      onPointerMissed={() => useEscena.getState().setHotspot(null)}
    >
      <XR store={xrStore}>
        <Suspense fallback={null}>
          <Entorno />
          {pideReal && <Escaneo />}
          {!ar && !real && <Calle />}
          {!ar && !real && <Fachadas />}
          {!ar && !real && <Tendido />}
          {!ar && !real && <Trafico />}
          <AscensorUrbano soloNodo={ar || real} />
          {!real && (muestraActual(estado) || simAR) && <EstadoActual sinNodo={simAR && estado === 'propuesta'} />}
          {muestraPropuesta(estado) && <PropuestaRemodelada />}
          {!sim && <Hotspots />}
          {!ar && <Comparador />}
          <VistaTecnica />
          <PostEfectos />
          <Captura />
        <PoseCamara />
          <FovAdaptable />
        </Suspense>
        <ControlesCamara />
        {sim && <PanelSimulador />}
        <OrigenXR />
      </XR>
    </Canvas>
  );
}
