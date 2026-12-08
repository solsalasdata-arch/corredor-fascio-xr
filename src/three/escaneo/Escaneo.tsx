import * as THREE from 'three';
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { rutaLocal, tramosEscaneo } from './escaneo';
import { useEscena } from '../../store/useEscena';

/**
 * Calle real escaneada (gaussian splats) con Spark. La librería (~3 MB) se descarga recién
 * cuando se activa «Calle real», así el visor no pesa más para quien no la usa.
 * Funciona igual en computadora, celular y dentro del visor (WebXR).
 */
export function Escaneo() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const { setEstadoEscaneo, setCalleReal } = useEscena.getState();
    let vivo = true;
    const quitar: (() => void)[] = [];
    // Si algo falla se vuelve a la calle modelada y la interfaz muestra el aviso
    const fallar = (motivo: string, e?: unknown) => {
      if (!vivo) return;
      console.warn(motivo, e);
      setEstadoEscaneo('error');
      setCalleReal(false);
    };
    const tramos = tramosEscaneo().map((t) => ({ ...t, url: rutaLocal(t.archivo) }));
    if (!tramos.length || tramos.some((t) => !t.url)) { fallar('Escaneo con ruta fuera del sitio'); return; }
    setEstadoEscaneo('cargando');
    import('@sparkjsdev/spark').then(({ SparkRenderer, SplatMesh }) => {
      if (!vivo) return;
      const spark = new SparkRenderer({ renderer: gl });
      scene.add(spark);
      quitar.push(() => { scene.remove(spark); spark.dispose(); });
      const cargas = tramos.map((t) => {
        const splat = new SplatMesh({ url: t.url! });
        splat.position.set(...t.posicion);
        splat.rotation.set(...(t.rotacion.map(THREE.MathUtils.degToRad) as [number, number, number]));
        splat.scale.setScalar(t.escala);
        scene.add(splat);
        quitar.push(() => { scene.remove(splat); splat.dispose(); });
        return splat.initialized;
      });
      // la calle modelada recién se retira cuando todos los tramos están listos
      return Promise.all(cargas).then(() => { if (vivo) setEstadoEscaneo('listo'); });
    }).catch((e) => fallar('No se pudo cargar el escaneo', e));
    return () => { vivo = false; quitar.forEach((f) => f()); if (useEscena.getState().estadoEscaneo !== 'error') setEstadoEscaneo('inactivo'); };
  }, [gl, scene]);
  return null;
}
