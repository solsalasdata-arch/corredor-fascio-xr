import * as THREE from 'three';
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { tramosEscaneo } from './escaneo';

/**
 * Calle real escaneada (gaussian splats) con Spark. La librería (~3 MB) se descarga recién
 * cuando se activa «Calle real», así el visor no pesa más para quien no la usa.
 * Funciona igual en computadora, celular y dentro del visor (WebXR).
 */
export function Escaneo() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const tramos = tramosEscaneo();
    if (!tramos.length) return;
    let vivo = true;
    const quitar: (() => void)[] = [];
    import('@sparkjsdev/spark').then(({ SparkRenderer, SplatMesh }) => {
      if (!vivo) return;
      const spark = new SparkRenderer({ renderer: gl });
      scene.add(spark);
      quitar.push(() => { scene.remove(spark); spark.dispose(); });
      for (const t of tramos) {
        const splat = new SplatMesh({ url: t.archivo });
        splat.position.set(...t.posicion);
        splat.rotation.set(...(t.rotacion.map(THREE.MathUtils.degToRad) as [number, number, number]));
        splat.scale.setScalar(t.escala);
        splat.initialized.catch(() => { if (vivo) console.warn('No se pudo cargar el escaneo', t.archivo); });
        scene.add(splat);
        quitar.push(() => { scene.remove(splat); splat.dispose(); });
      }
    }).catch((e) => console.warn('No se pudo cargar Spark para el escaneo', e));
    return () => { vivo = false; quitar.forEach((f) => f()); };
  }, [gl, scene]);
  return null;
}
