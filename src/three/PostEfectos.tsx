import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { propuestaConfig } from '../config/propuestaConfig';
import { useEscena } from '../store/useEscena';
import { esMovil } from './util/dispositivo';

/** Postproceso: oclusión ambiental N8AO, bloom de luminarias LED y tone mapping AgX. En celulares, AO y antialias más livianos. */
export function PostEfectos({ reducida }: { reducida: boolean }) {
  const enXR = useEscena((s) => s.enXR);
  const tecnica = useEscena((s) => s.vistaTecnica);
  const render = useEscena((s) => s.modoRender);
  if (enXR || tecnica) return null;
  return (
    <EffectComposer multisampling={reducida ? 0 : esMovil && !render ? 2 : 4}>
      {!reducida && <N8AO aoRadius={1.6} distanceFalloff={1.2} intensity={2.4} quality={render ? 'high' : esMovil ? 'performance' : propuestaConfig.escena.calidadAO} halfRes={!render} />}
      <Bloom luminanceThreshold={1.1} intensity={0.55} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.3} darkness={0.45} />
      {/* grano de sensor muy sutil: quita el aspecto «limpio de videojuego» */}
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.08} />
    </EffectComposer>
  );
}
