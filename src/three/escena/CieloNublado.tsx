import * as THREE from 'three';
import { useEffect, useMemo } from 'react';

/**
 * Cielo cubierto de Jujuy (como en el video de relevamiento): capa de estratocúmulos gris
 * con zonas más claras y más oscuras, horizonte velado por la bruma. Se dibuja con un shader
 * (sin descargas) y el mismo domo se usa para la iluminación ambiental (IBL), así la luz difusa
 * de la escena coincide con el cielo que se ve.
 */
const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  // sin traslación: el domo siempre queda centrado en la cámara (no se recorta al alejarse)
  vec4 p = vec4(mat3(modelViewMatrix) * position, 1.0);
  gl_Position = projectionMatrix * p;
}`;

const frag = /* glsl */ `
uniform float uBrillo;
varying vec3 vDir;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ruido(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * ruido(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  // proyección sobre la capa de nubes (plano a cierta altura): las nubes se achican hacia el horizonte
  vec2 uv = d.xz / (h + 0.12);
  float n = fbm(vec3(uv * 0.9, 0.0));
  float n2 = fbm(vec3(uv * 2.6 + 5.0, 1.0));
  float cuerpo = smoothstep(0.3, 0.75, n * 0.75 + n2 * 0.35);
  // tonos: base gris medio, panzas oscuras y bordes iluminados
  vec3 claro = vec3(0.86, 0.875, 0.89);
  vec3 medio = vec3(0.70, 0.72, 0.745);
  vec3 oscuro = vec3(0.47, 0.49, 0.52);
  vec3 col = mix(claro, medio, smoothstep(0.2, 0.6, cuerpo));
  col = mix(col, oscuro, smoothstep(0.55, 0.95, cuerpo) * 0.85);
  col += (n2 - 0.5) * 0.06;
  // bruma en el horizonte y hacia abajo (debajo del horizonte la tapan los cerros)
  vec3 bruma = vec3(0.80, 0.815, 0.82);
  col = mix(bruma, col, smoothstep(0.0, 0.28, h));
  if (d.y < 0.0) col = mix(bruma, vec3(0.42, 0.44, 0.42), smoothstep(0.0, -0.3, d.y));
  gl_FragColor = vec4(col * uBrillo, 1.0);
  #include <colorspace_fragment>
}`;

export function CieloNublado({ brillo = 1.35, radio = 1000 }: { brillo?: number; radio?: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, uniforms: { uBrillo: { value: brillo } },
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  }), [brillo]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-1000} frustumCulled={false} scale={radio}>
      <sphereGeometry args={[1, 48, 24]} />
    </mesh>
  );
}
