import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Suspense } from 'react';
import { Entorno } from '../three/escena/Entorno';
import { Auto, Colectivo } from '../three/escena/Vehiculos';
import { PostEfectos } from '../three/PostEfectos';
import { useMat } from '../three/util/materiales';

/** Herramienta interna (solo en desarrollo, `?view=taller`): vitrina de vehículos para ajustar el modelado. */
function Piso() {
  const m = useMat();
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={m.asfalto} receiveShadow>
      <planeGeometry args={[80, 60]} />
    </mesh>
  );
}

function Exponer() {
  const st = useThree();
  (window as unknown as { __taller: unknown }).__taller = st;
  return null;
}

export default function Taller() {
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows="percentage" camera={{ position: [9, 3.2, 10], fov: 40 }} gl={{ antialias: true }}>
        <Suspense fallback={null}>
          <Entorno />
          <Piso />
          {[0, 1, 2, 3].map((p, i) => <Auto key={p} pintura={p} position={[0, 0, -6 + i * 3.4]} haz={false} />)}
          <Colectivo position={[-1, 0, 8]} linea="9" destino="SANTA ANA - ALTO COMEDERO" color="#F2C21B" />
          <Colectivo position={[-1, 0, 12]} linea="15" destino="CENTRO" />
          <PostEfectos reducida={false} />
        </Suspense>
        <OrbitControls makeDefault target={[0, 0.8, 0]} />
        <Exponer />
      </Canvas>
    </div>
  );
}
