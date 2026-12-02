import { useFrame } from '@react-three/fiber';
import { T } from '../../config/trazado';
import { useEscena } from '../../store/useEscena';
import { materiales } from '../util/materiales';
import { Caja, Cartel } from '../escena/Elementos';

/** Tótem de seguridad: domo 360°, cámaras, botón de emergencia, intercomunicador y baliza. */
export function TotemSeguridad() {
  const m = materiales('propuesta');
  const horario = useEscena((s) => s.horario);
  useFrame(({ clock }) => {
    const base = horario === 'noche' ? 8 : horario === 'tarde' ? 4 : 2.2;
    m.ledAlertaAzul.emissiveIntensity = base * (0.45 + 0.55 * Math.max(0, Math.sin(clock.elapsedTime * 3)));
    m.botonSOS.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 2) * 0.6;
  });
  const h = 3.7;
  return (
    <group name="totem-seguridad" position={[-7, T.alturaCordon, T.cordonPropuesta + 0.7]}>
      <Caja p={[0, 0.08, 0]} s={[0.7, 0.16, 0.7]} m={m.hormigon} />
      <Caja p={[0, h / 2, 0]} s={[0.36, h, 0.36]} m={m.aceroOscuro} />
      <Caja p={[0, 2.4, 0]} s={[0.37, 0.5, 0.37]} m={m.aceroPintado} />
      {/* Panel de emergencia (cara vereda) */}
      <Caja p={[0, 1.35, 0.185]} s={[0.3, 0.62, 0.02]} m={m.plasticoGris} sombra={false} />
      <mesh position={[0, 1.22, 0.2]} rotation={[Math.PI / 2, 0, 0]} material={m.botonSOS}>
        <cylinderGeometry args={[0.075, 0.075, 0.03, 24]} />
      </mesh>
      {[-0.06, 0, 0.06].map((x) => [1.47, 1.53].map((y) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.197]} rotation={[Math.PI / 2, 0, 0]} material={m.goma}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 8]} />
        </mesh>
      )))}
      <Cartel texto="EMERGENCIA 24 HS" ancho={0.28} alto={0.05} position={[0, 1.6, 0.197]} fondo="#E5484D" />
      <Cartel texto="SOS" ancho={0.14} alto={0.05} position={[0, 1.1, 0.197]} fondo="#2a2f35" />
      <Cartel texto="SEGURIDAD CIUDADANA" ancho={0.34} alto={0.06} position={[0, 2.4, 0.187]} fondo="#0A6CC2" />
      <Cartel texto="SEGURIDAD CIUDADANA" ancho={0.34} alto={0.06} position={[0, 2.4, -0.187]} rotation={[0, Math.PI, 0]} fondo="#0A6CC2" />
      {/* Baliza de alerta */}
      <mesh position={[0, h + 0.1, 0]} material={m.ledAlertaAzul}>
        <cylinderGeometry args={[0.2, 0.2, 0.18, 24]} />
      </mesh>
      <Caja p={[0, h + 0.22, 0]} s={[0.44, 0.06, 0.44]} m={m.aceroOscuro} />
      {/* Cámaras perimetrales 360° */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI) / 2 + Math.PI / 4, 0]}>
          <Caja p={[0, h + 0.36, 0.3]} s={[0.1, 0.1, 0.22]} m={m.figura} />
          <Caja p={[0, h + 0.36, 0.415]} s={[0.07, 0.07, 0.01]} m={m.vidrioOscuro} sombra={false} />
        </group>
      ))}
      {/* Domo PTZ */}
      <Caja p={[0, h + 0.5, 0]} s={[0.3, 0.12, 0.3]} m={m.figura} />
      <mesh position={[0, h + 0.44, 0]} rotation={[Math.PI, 0, 0]} material={m.vidrioOscuro} castShadow>
        <sphereGeometry args={[0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}
