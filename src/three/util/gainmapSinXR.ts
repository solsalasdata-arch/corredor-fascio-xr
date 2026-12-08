import type * as THREE from 'three';

/**
 * Los cielos son JPEG con gainmap: HDRJPGLoader los reconstruye dibujando un quad con una cámara
 * ortográfica en un render target, usando el renderer de la escena. Si eso ocurre con una sesión XR
 * activa (p. ej. al cambiar de horario desde el panel VR), Three.js reemplaza la cámara por las del
 * casco y el cielo queda mal reconstruido (y cacheado). Este proxy desactiva XR solo durante ese dibujo.
 */
const cache = new WeakMap<THREE.WebGLRenderer, THREE.WebGLRenderer>();

export function rendererSinXR(gl: THREE.WebGLRenderer): THREE.WebGLRenderer {
  let proxy = cache.get(gl);
  if (proxy) return proxy;
  proxy = new Proxy(gl, {
    get(target, prop, receiver) {
      if (prop === 'render') {
        return (scene: THREE.Object3D, camera: THREE.Camera) => {
          const xrActivo = target.xr.enabled;
          target.xr.enabled = false;
          try {
            target.render(scene, camera);
          } finally {
            target.xr.enabled = xrActivo;
          }
        };
      }
      const v = Reflect.get(target, prop, receiver);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  cache.set(gl, proxy);
  return proxy;
}

/** `extensions` para <Environment>: hace que el decodificador de gainmap use el renderer sin XR. */
export function decodificarSinXR(gl: THREE.WebGLRenderer) {
  return (loader: THREE.Loader) => {
    const l = loader as THREE.Loader & { setRenderer?: (r: THREE.WebGLRenderer) => unknown };
    l.setRenderer?.(rendererSinXR(gl));
  };
}
