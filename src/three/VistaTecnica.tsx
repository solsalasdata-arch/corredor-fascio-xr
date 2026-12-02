import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import { T } from '../config/trazado';
import { muestraActual, muestraPropuesta, useEscena } from '../store/useEscena';
import { materialTecnico, type Grupo } from './util/materiales';
import { FUENTE_BOLD } from './util/fuentes';

const FONDO = new THREE.Color('#081322');

function grupoDe(o: THREE.Object3D): Grupo {
  let p: THREE.Object3D | null = o;
  while (p) {
    if (p.userData.grupo) return p.userData.grupo as Grupo;
    p = p.parent;
  }
  return 'comun';
}

const esPBR = (m: THREE.Material | THREE.Material[]) => (Array.isArray(m) ? m[0] : m) instanceof THREE.MeshStandardMaterial;

function Cota({ p, texto, color }: { p: [number, number, number]; texto: string; color: string }) {
  return (
    <Billboard position={p}>
      <Text font={FUENTE_BOLD} fontSize={0.3} color={color} outlineWidth={0.02} outlineColor="#000" anchorX="center">{texto}</Text>
    </Billboard>
  );
}

/** Vista técnica BIM: wireframe por fase (existente = naranja, propuesta = cian) y cotas. */
export function VistaTecnica() {
  const activa = useEscena((s) => s.vistaTecnica);
  const estado = useEscena((s) => s.estado);
  const scene = useThree((s) => s.scene);
  const prev = useRef(false);
  useFrame(() => {
    if (activa) {
      scene.background = FONDO;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || m.userData.matOriginal || !esPBR(m.material)) return;
        m.userData.matOriginal = m.material;
        m.material = materialTecnico(grupoDe(m));
      });
    }
    prev.current = activa;
  });
  useEffect(() => {
    if (activa) return;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.matOriginal) {
        m.material = m.userData.matOriginal;
        delete m.userData.matOriginal;
      }
    });
  }, [activa, scene]);
  if (!activa) return null;
  const H = T.medioAnchoCalzada;
  return (
    <group>
      <gridHelper args={[240, 120, '#1f4f7a', '#12304d']} position={[0, 0.02, 0]} />
      <Cota p={[-20, 0.8, 0]} texto={`Calzada ${(2 * H).toFixed(1).replace('.', ',')} m`} color="#cfe3ff" />
      {muestraActual(estado) && <Cota p={[-12, 2.4, 10.2]} texto={`Vereda actual ${(T.lineaFachada - H).toFixed(2).replace('.', ',')} m`} color="#ff8a3d" />}
      {muestraPropuesta(estado) && (
        <>
          <Cota p={[-12, 3.2, 9]} texto={`Vereda propuesta ${(T.lineaFachada - T.cordonPropuesta).toFixed(2).replace('.', ',')} m`} color="#00e5ff" />
          <Cota p={[-24, 1.2, (T.anchoCarril + T.cordonPropuesta) / 2]} texto={`Carril exclusivo ${(T.cordonPropuesta - T.anchoCarril).toFixed(1).replace('.', ',')} m`} color="#00e5ff" />
          <Cota p={[0, 4.4, 9.3]} texto="Refugio 7,2 × 3,3 m" color="#00e5ff" />
        </>
      )}
    </group>
  );
}
