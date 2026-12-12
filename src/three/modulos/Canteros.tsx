import { useMemo } from 'react';
import * as THREE from 'three';
import { T } from '../../config/trazado';
import { aleatorio } from '../util/geometria';
import { materiales } from '../util/materiales';
import { Caja } from '../escena/Elementos';
import { mergeSimple } from '../escena/Calle';

/** Tramos (en X) con cantero separador entre el carril exclusivo y los carriles generales, junto a las dársenas y fuera de los cruces. */
export const CANTEROS: [number, number][] = [[-96, -86], [-80, -67], [-62, -54], [-1, 14], [19, 27], [36, 46], [58, 72]];
const ANCHO = 0.8, ALTO = 0.2;

/** Isleta de hormigón con extremos redondeados, plantada con pastos ornamentales y arbustos bajos. */
function Cantero({ x0, x1, semilla }: { x0: number; x1: number; semilla: number }) {
  const m = materiales('propuesta');
  const largo = x1 - x0, xc = (x0 + x1) / 2;
  const [pastos, secos, arbustos] = useMemo(() => {
    const r = aleatorio(semilla * 31 + 7);
    const verdes: THREE.BufferGeometry[] = [], pajizos: THREE.BufferGeometry[] = [], matas: THREE.BufferGeometry[] = [];
    for (let x = -largo / 2 + 0.1; x < largo / 2 - 0.1; x += 0.3 + r() * 0.25) {
      const z = (r() - 0.5) * (ANCHO - 0.35);
      if (r() < 0.22) {
        const s = 0.2 + r() * 0.14;
        const g = new THREE.IcosahedronGeometry(s, 1);
        g.scale(1.25, 0.75, 1);
        g.translate(x, ALTO + s * 0.55, z);
        matas.push(g);
        continue;
      }
      const destino = r() < 0.3 ? pajizos : verdes;
      const hojas = 7 + Math.floor(r() * 4), alto = 0.4 + r() * 0.35;
      for (let i = 0; i < hojas; i++) {
        const g = new THREE.ConeGeometry(0.035, alto * (0.7 + r() * 0.3), 4, 1);
        g.translate(0, alto * 0.42, 0);
        g.rotateZ((r() - 0.5) * 0.9);
        g.rotateY(r() * Math.PI * 2);
        g.translate(x + (r() - 0.5) * 0.1, ALTO, z + (r() - 0.5) * 0.1);
        destino.push(g);
      }
    }
    return [mergeSimple(verdes), mergeSimple(pajizos), mergeSimple(matas)];
  }, [largo, semilla]);
  return (
    <group position={[xc, 0, -T.anchoCarril + 0.2]}>
      <Caja p={[0, ALTO / 2, 0]} s={[largo, ALTO, ANCHO]} m={m.hormigon} esc={1} />
      {[-1, 1].map((k) => (
        <mesh key={k} position={[(k * largo) / 2, ALTO / 2, 0]} material={m.hormigon} castShadow receiveShadow>
          <cylinderGeometry args={[ANCHO / 2, ANCHO / 2, ALTO, 20]} />
        </mesh>
      ))}
      <Caja p={[0, ALTO + 0.004, 0]} s={[largo, 0.01, ANCHO - 0.24]} m={m.tierra} sombra={false} />
      <mesh geometry={pastos} material={m.follaje} castShadow />
      <mesh geometry={secos} material={m.follajeSeco} castShadow />
      <mesh geometry={arbustos} material={m.follaje} castShadow />
      {/* Línea amarilla de borde hacia los carriles generales */}
      <Caja p={[0, 0.008, ANCHO / 2 + 0.2]} s={[largo + ANCHO, 0.01, 0.12]} m={m.pinturaAmarilla} sombra={false} />
    </group>
  );
}

export function Canteros() {
  return (
    <group name="canteros">
      {CANTEROS.map(([a, b], i) => <Cantero key={a} x0={a} x1={b} semilla={i + 1} />)}
    </group>
  );
}
