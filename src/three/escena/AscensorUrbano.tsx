import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { propuestaConfig } from '../../config/propuestaConfig';
import { T, ESQUINA_OESTE } from '../../config/trazado';
import { useMat } from '../util/materiales';
import { Arbol, Bloque, Caja, Cartel } from './Elementos';

/** Plaza sin edificios en la vereda norte, junto a calle Lamadrid, donde se ubica la torre. */
export const PLAZA_ASCENSOR = { x0: 12, x1: ESQUINA_OESTE - T.calleTransversal.veredas } as const;

const TX = 19.5, TZ = -19.5; // centro de la torre
const LADO = 5, ALTO = 24;
const Z_BARRANCA = -62, ALTO_BARRANCA = 23;

/**
 * Silueta estilizada del Ascensor Urbano (torre vidriada + pasarela) como referencia
 * de conectividad multimodal, hacia el sector del parque Xibi Xibi.
 */
export function AscensorUrbano() {
  const m = useMat();
  const cabina = useRef<THREE.Group>(null);
  const matBarranca = useMemo(() => new THREE.MeshStandardMaterial({ color: '#77735a', roughness: 1, flatShading: true }), []);
  useFrame(({ clock }) => {
    // Sube y baja con pausas en cada nivel (ciclo de 24 s).
    const u = (clock.elapsedTime % 24) / 24;
    const k = u < 0.2 ? 0 : u < 0.5 ? (u - 0.2) / 0.3 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
    const e = k * k * (3 - 2 * k);
    if (cabina.current) cabina.current.position.y = 0.4 + e * (ALTO - 3.4);
  });
  const h = LADO / 2;
  const x0 = TX - h, x1 = TX + h, z0 = TZ - h, z1 = TZ + h;
  const zPas0 = z0, zPas1 = Z_BARRANCA;
  const largoPas = zPas0 - zPas1;
  const diagonales = Math.floor(largoPas / 4);
  return (
    <group name="ascensor-urbano">
      {/* Plaza de acceso */}
      <Bloque x={[PLAZA_ASCENSOR.x0, PLAZA_ASCENSOR.x1]} y={[0, T.alturaCordon]} z={[-T.lineaFachada - 14, -T.lineaFachada]} m={m.veredaNueva} esc={1.2} sombra={false} />
      <Bloque x={[x0 - 0.6, x1 + 0.6]} y={[T.alturaCordon, 0.6]} z={[z0 - 0.6, z1 + 0.6]} m={m.hormigon} />
      {/* Columnas y anillos de la torre */}
      {[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z], i) => (
        <Caja key={i} p={[x, ALTO / 2 + 0.6, z]} s={[0.4, ALTO, 0.4]} m={m.aceroOscuro} />
      ))}
      {Array.from({ length: 6 }, (_, i) => 0.6 + (i + 1) * (ALTO / 6)).map((y) => (
        <group key={y}>
          <Caja p={[TX, y, z0]} s={[LADO, 0.2, 0.22]} m={m.aceroOscuro} />
          <Caja p={[TX, y, z1]} s={[LADO, 0.2, 0.22]} m={m.aceroOscuro} />
          <Caja p={[x0, y, TZ]} s={[0.22, 0.2, LADO]} m={m.aceroOscuro} />
          <Caja p={[x1, y, TZ]} s={[0.22, 0.2, LADO]} m={m.aceroOscuro} />
        </group>
      ))}
      {/* Piel de vidrio */}
      <Bloque x={[x0 + 0.1, x1 - 0.1]} y={[0.6, ALTO + 0.6]} z={[z1 - 0.02, z1]} m={m.vidrio} sombra={false} />
      <Bloque x={[x0 + 0.1, x1 - 0.1]} y={[0.6, ALTO + 0.6]} z={[z0, z0 + 0.02]} m={m.vidrio} sombra={false} />
      <Bloque x={[x0, x0 + 0.02]} y={[0.6, ALTO + 0.6]} z={[z0 + 0.1, z1 - 0.1]} m={m.vidrio} sombra={false} />
      <Bloque x={[x1 - 0.02, x1]} y={[0.6, ALTO + 0.6]} z={[z0 + 0.1, z1 - 0.1]} m={m.vidrio} sombra={false} />
      {/* Cabina en movimiento */}
      <group ref={cabina} position={[TX, 0.4, TZ]}>
        <Caja p={[0, 1.4, 0]} s={[2.2, 2.6, 2.2]} m={m.aceroPintado} />
        <Caja p={[0, 1.5, 1.11]} s={[1.8, 2, 0.02]} m={m.ledCalido} sombra={false} />
      </group>
      {/* Sala de máquinas y cartel */}
      <Bloque x={[x0 - 0.4, x1 + 0.4]} y={[ALTO + 0.6, ALTO + 3.6]} z={[z0 - 0.4, z1 + 0.4]} m={m.aceroOscuro} />
      <Cartel texto={propuestaConfig.nombreAscensor} ancho={5.2} alto={0.7} position={[TX, ALTO + 2.1, z1 + 0.42]} fondo={propuestaConfig.paletaCampana.primario} />
      {/* Pasarela peatonal hacia la barranca */}
      <group position={[TX, ALTO - 2.4, (zPas0 + zPas1) / 2]}>
        <Caja p={[0, 0, 0]} s={[3, 0.35, largoPas]} m={m.aceroOscuro} />
        <Caja p={[0, 3, 0]} s={[3.2, 0.25, largoPas]} m={m.aceroOscuro} />
        {[-1.5, 1.5].map((x) => (
          <group key={x}>
            <Caja p={[x, 1.5, 0]} s={[0.02, 2.7, largoPas]} m={m.vidrio} sombra={false} />
            <Caja p={[x, 0.25, 0]} s={[0.16, 0.16, largoPas]} m={m.acero} />
            <Caja p={[x, 2.85, 0]} s={[0.16, 0.16, largoPas]} m={m.acero} />
            {Array.from({ length: diagonales }, (_, i) => -largoPas / 2 + 2 + i * 4).map((z, i) => (
              <Caja key={z} p={[x, 1.55, z]} s={[0.1, 0.1, 3.4]} m={m.acero} rot={[i % 2 ? 0.62 : -0.62, 0, 0]} />
            ))}
          </group>
        ))}
      </group>
      {/* Barranca / sector alto con arbolado */}
      <Bloque x={[-30, 70]} y={[0, ALTO_BARRANCA]} z={[Z_BARRANCA - 40, Z_BARRANCA]} m={matBarranca} />
      <Bloque x={[TX - 3, TX + 3]} y={[ALTO_BARRANCA, ALTO_BARRANCA + 3.2]} z={[Z_BARRANCA - 5, Z_BARRANCA]} m={m.hormigon} />
      {[-18, -6, 6, 34, 46, 58].map((x, i) => (
        <Arbol key={x} position={[x, ALTO_BARRANCA, Z_BARRANCA - 4 - (i % 3) * 3]} tipo={i % 3 === 1 ? 'lapacho' : 'verde'} escala={1.3} semilla={40 + i} />
      ))}
    </group>
  );
}
