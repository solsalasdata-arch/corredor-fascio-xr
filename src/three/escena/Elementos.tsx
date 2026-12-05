import * as THREE from 'three';
import { forwardRef, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { cajaMundo, aleatorio } from '../util/geometria';
import { lienzo, textura } from '../util/texturas';
import { useEscena } from '../../store/useEscena';
import { desregistrarExtra, registrarExtra, useGrupo, useMat } from '../util/materiales';

type V3 = [number, number, number];

/** Copa de árbol orgánica: esfera suave deformada con ruido (sin facetas), 3 variantes compartidas. */
const COPAS: THREE.BufferGeometry[] = [];
export function geoCopa(variante = 0, lejana = false) {
  const v = ((variante % 3) + 3) % 3;
  const k = v + (lejana ? 3 : 0);
  if (COPAS[k]) return COPAS[k];
  const g = lejana ? new THREE.SphereGeometry(1, 18, 12) : new THREE.SphereGeometry(1, 32, 22);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    a.fromBufferAttribute(pos, i);
    const n = Math.sin(a.x * 3.1 + v * 1.7) * Math.sin(a.y * 2.7 + v * 2.3) * Math.sin(a.z * 3.3 + v * 0.9) * 0.2
      + Math.sin(a.x * 7.3 + v) * Math.sin(a.y * 8.1 + 1.3) * Math.sin(a.z * 6.7 + v * 2) * (lejana ? 0.05 : 0.1);
    a.multiplyScalar(1 + n);
    a.y *= 0.82;
    pos.setXYZ(i, a.x, a.y, a.z);
  }
  g.computeVertexNormals();
  COPAS[k] = g;
  return g;
}

/** Caja simple. `esc` = repetición de textura en metros (UV en coordenadas de mundo). */
export function Caja({
  p, s, m, esc, sombra = true, rot,
}: { p: V3; s: V3; m: THREE.Material; esc?: number; sombra?: boolean; rot?: V3 }) {
  const geo = useMemo(() => (esc ? cajaMundo(s[0], s[1], s[2], esc) : null), [s, esc]);
  return (
    <mesh position={p} rotation={rot} material={m} castShadow={sombra} receiveShadow>
      {geo ? <primitive object={geo} attach="geometry" /> : <boxGeometry args={s} />}
    </mesh>
  );
}

/** Caja definida por sus límites (x0..x1, y0..y1, z0..z1). */
export function Bloque({ x, y, z, m, esc, sombra }: { x: [number, number]; y: [number, number]; z: [number, number]; m: THREE.Material; esc?: number; sombra?: boolean }) {
  const s: V3 = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
  const p: V3 = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2];
  return <Caja p={p} s={s} m={m} esc={esc} sombra={sombra} />;
}

/** Textura emisiva para carteles con texto (letrero del colectivo, etc). */
export function useCartel(texto: string, color: string, fondo = '#0b0b0b', w = 512, h = 64) {
  const grupo = useGrupo();
  const mat = useMemo(() => {
    const c = lienzo(w, h, (ctx) => {
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.font = `bold ${Math.round(h * 0.7)}px Inter, Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(texto, w / 2, h / 2 + 2);
    });
    const t = textura(c);
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.2, roughness: 0.4 });
    registrarExtra(grupo, m);
    return m;
  }, [texto, color, fondo, w, h, grupo]);
  useEffect(() => () => { desregistrarExtra(grupo, mat); mat.map?.dispose(); mat.dispose(); }, [mat, grupo]);
  return mat;
}

// ───────────────────────────── Colectivo ─────────────────────────────
export const Colectivo = forwardRef<THREE.Group, { linea?: string; destino?: string; color?: string; position?: V3; rotation?: V3 }>(
  function Colectivo({ linea = '15', destino = 'CENTRO', color = '#0A6CC2', position, rotation }, ref) {
    const m = useMat();
    const grupo = useGrupo();
    const franja = useMemo(() => {
      const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4 });
      registrarExtra(grupo, mat);
      return mat;
    }, [color, grupo]);
    const ver = useEscena((s) => s.vehiculos);
    const cartel = useCartel(`${linea}  ${destino}`, '#ffb020');
    const L = 12, W = 2.55;
    const ruedas: V3[] = [[4.1, 0.5, 1.1], [4.1, 0.5, -1.1], [-3.4, 0.5, 1.1], [-3.4, 0.5, -1.1]];
    return (
      <group ref={ref} position={position} rotation={rotation} visible={ver}>
        <HazFaros x={L / 2} />
        <RoundedBox args={[L, 2.75, W]} radius={0.14} smoothness={3} position={[0, 0.35 + 1.375, 0]} material={m.carroceriaBlanca} castShadow receiveShadow />
        {/* banda de ventanas */}
        {[1, -1].map((s) => (
          <Caja key={s} p={[-0.3, 2.05, s * (W / 2 + 0.005)]} s={[10.6, 1.05, 0.02]} m={m.vidrioOscuro} sombra={false} />
        ))}
        {/* faldón en el color de la línea, parantes entre ventanas y pasarruedas */}
        {[1, -1].map((s) => (
          <Caja key={'f' + s} p={[0, 0.98, s * (W / 2 + 0.006)]} s={[L - 0.3, 0.95, 0.02]} m={franja} sombra={false} />
        ))}
        {[1, -1].map((s) => [-4.6, -3.1, -1.6, -0.5, 0.9, 2.4, 3.9].map((x) => (
          <Caja key={`v${s}${x}`} p={[x, 2.05, s * (W / 2 + 0.012)]} s={[0.09, 1.07, 0.02]} m={m.carroceriaBlanca} sombra={false} />
        )))}
        {[1, -1].map((s) => [4.1, -3.4].map((x) => (
          <mesh key={`a${s}${x}`} position={[x, 0.52, s * (W / 2 + 0.014)]} rotation={[Math.PI / 2, 0, 0]} material={m.goma}>
            <cylinderGeometry args={[0.62, 0.62, 0.02, 20, 1, false, Math.PI / 2, Math.PI]} />
          </mesh>
        )))}
        {[1, -1].map((s) => (
          <group key={'e' + s} position={[L / 2 + 0.18, 2.55, s * (W / 2 + 0.16)]}>
            <Caja p={[-0.12, 0.12, -s * 0.08]} s={[0.3, 0.04, 0.04]} m={m.goma} sombra={false} />
            <Caja p={[0, -0.12, 0]} s={[0.06, 0.42, 0.2]} m={m.goma} sombra={false} />
          </group>
        ))}
        <Caja p={[L / 2 + 0.03, 0.5, 0]} s={[0.12, 0.3, W - 0.06]} m={m.plasticoGris} sombra={false} />
        <Caja p={[-L / 2 - 0.03, 0.5, 0]} s={[0.12, 0.3, W - 0.06]} m={m.plasticoGris} sombra={false} />
        <Caja p={[L / 2 + 0.01, 1.0, 0]} s={[0.03, 0.42, W - 0.3]} m={franja} sombra={false} />
        <Caja p={[-L / 2 - 0.01, 1.25, 0]} s={[0.03, 0.9, W - 0.3]} m={franja} sombra={false} />
        {/* puertas lado vereda (+z) */}
        <Caja p={[4.85, 1.45, W / 2 + 0.01]} s={[1.1, 2.1, 0.02]} m={m.vidrioOscuro} sombra={false} />
        <Caja p={[0.2, 1.45, W / 2 + 0.01]} s={[1.1, 2.1, 0.02]} m={m.vidrioOscuro} sombra={false} />
        {/* parabrisas y luneta */}
        <Caja p={[L / 2 + 0.005, 1.95, 0]} s={[0.02, 1.55, W - 0.25]} m={m.vidrioOscuro} sombra={false} />
        <Caja p={[-L / 2 - 0.005, 2.2, 0]} s={[0.02, 0.9, W - 0.5]} m={m.vidrioOscuro} sombra={false} />
        <mesh position={[L / 2 + 0.02, 2.93, 0]} rotation={[0, Math.PI / 2, 0]} material={cartel}>
          <planeGeometry args={[2.1, 0.26]} />
        </mesh>
        {[0.85, -0.85].map((z) => (
          <Caja key={z} p={[L / 2 + 0.01, 0.75, z]} s={[0.04, 0.16, 0.42]} m={m.faroBus} sombra={false} />
        ))}
        {[0.95, -0.95].map((z) => (
          <Caja key={'s' + z} p={[-L / 2 - 0.01, 0.9, z]} s={[0.04, 0.3, 0.22]} m={m.stopBus} sombra={false} />
        ))}
        <Caja p={[-1.5, 3.25, 0]} s={[3, 0.3, 1.8]} m={m.plasticoGris} />
        {ruedas.map((r, i) => <Rueda key={i} p={r} r={0.5} ancho={0.32} />)}
      </group>
    );
  },
);

// ───────────────────────────── Auto ─────────────────────────────
/** Haz de los faros delanteros (solo se ve en Modo Noche). */
function HazFaros({ x }: { x: number }) {
  const m = useMat();
  return (
    <mesh position={[x + 4, 0.55, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.conoLuz}>
      <cylinderGeometry args={[1.5, 0.25, 8, 16, 1, true]} />
    </mesh>
  );
}

/** Silueta lateral extruida (sedán): carrocería con pasarruedas y cabina vidriada por separado. */
function perfil(puntos: [number, number][], ancho: number, bisel: number) {
  const f = new THREE.Shape();
  puntos.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: ancho - bisel * 2, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.8, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(ancho - bisel * 2) / 2);
  return g;
}
const arco = (cx: number, r: number, n = 7): [number, number][] =>
  Array.from({ length: n }, (_, i) => { const t = Math.PI - (i / (n - 1)) * Math.PI; return [cx - Math.cos(t) * r, 0.3 + Math.sin(t) * r] as [number, number]; }).reverse();
let GEO_AUTO: { cuerpo: THREE.BufferGeometry; cabina: THREE.BufferGeometry } | null = null;
function geoAuto() {
  if (GEO_AUTO) return GEO_AUTO;
  const cuerpo = perfil([
    [2.16, 0.3], ...arco(1.35, 0.4), ...arco(-1.35, 0.4), [-2.14, 0.3], [-2.17, 0.62], [-2.1, 0.94], [-1.62, 1.02], [0.9, 1.0], [1.75, 0.9], [2.1, 0.76], [2.17, 0.5],
  ], 1.78, 0.09);
  const cabina = perfil([[-1.6, 1.0], [-1.18, 1.4], [-0.9, 1.47], [0.05, 1.47], [0.3, 1.42], [0.98, 1.0]], 1.56, 0.07);
  GEO_AUTO = { cuerpo, cabina };
  return GEO_AUTO;
}

function Rueda({ p, r, ancho }: { p: V3; r: number; ancho: number }) {
  const m = useMat();
  return (
    <group position={p}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m.goma} castShadow>
        <cylinderGeometry args={[r, r, ancho, 22]} />
      </mesh>
      <mesh position={[0, 0, Math.sign(p[2]) * (ancho / 2 + 0.004)]} rotation={[Math.PI / 2, 0, 0]} material={m.llanta}>
        <cylinderGeometry args={[r * 0.62, r * 0.62, 0.012, 18]} />
      </mesh>
      <mesh position={[0, 0, Math.sign(p[2]) * (ancho / 2 + 0.012)]} rotation={[Math.PI / 2, 0, 0]} material={m.goma}>
        <cylinderGeometry args={[r * 0.2, r * 0.2, 0.012, 10]} />
      </mesh>
    </group>
  );
}

export const Auto = forwardRef<THREE.Group, { pintura?: number; position?: V3; rotation?: V3; haz?: boolean }>(function Auto(
  { pintura = 0, position, rotation, haz = true },
  ref,
) {
  const m = useMat();
  const p = m.pinturas[pintura % m.pinturas.length];
  const ver = useEscena((s) => s.vehiculos);
  const g = geoAuto();
  return (
    <group ref={ref} position={position} rotation={rotation} visible={ver}>
      {haz && <HazFaros x={2.16} />}
      <mesh geometry={g.cuerpo} material={p} castShadow receiveShadow />
      <mesh geometry={g.cabina} material={m.vidrioOscuro} castShadow />
      {/* techo y parantes en color de carrocería */}
      <Caja p={[-0.42, 1.475, 0]} s={[1.0, 0.03, 1.44]} m={p} sombra={false} />
      {[0.785, -0.785].map((z) => (
        <Caja key={'p' + z} p={[-0.38, 1.22, z]} s={[0.07, 0.46, 0.012]} m={p} sombra={false} />
      ))}
      {/* espejos, paragolpes, patentes y ópticas */}
      {[0.93, -0.93].map((z) => (
        <Caja key={'e' + z} p={[0.72, 1.06, z]} s={[0.14, 0.1, 0.1]} m={p} sombra={false} />
      ))}
      <Caja p={[2.15, 0.44, 0]} s={[0.1, 0.16, 1.66]} m={m.plasticoGris} sombra={false} />
      <Caja p={[-2.15, 0.46, 0]} s={[0.1, 0.16, 1.66]} m={m.plasticoGris} sombra={false} />
      <Caja p={[2.21, 0.46, 0]} s={[0.01, 0.11, 0.4]} m={m.carroceriaBlanca} sombra={false} />
      <Caja p={[-2.21, 0.5, 0]} s={[0.01, 0.11, 0.4]} m={m.carroceriaBlanca} sombra={false} />
      {[0.62, -0.62].map((z) => (
        <Caja key={z} p={[2.15, 0.74, z]} s={[0.06, 0.1, 0.36]} m={m.faroBus} sombra={false} />
      ))}
      {[0.64, -0.64].map((z) => (
        <Caja key={'s' + z} p={[-2.15, 0.82, z]} s={[0.06, 0.1, 0.34]} m={m.stopBus} sombra={false} />
      ))}
      {([[1.35, 0.78], [1.35, -0.78], [-1.35, 0.78], [-1.35, -0.78]] as const).map(([x, z], i) => (
        <Rueda key={i} p={[x, 0.33, z]} r={0.33} ancho={0.22} />
      ))}
    </group>
  );
});

// ───────────────────────── Figura de escala (persona) ─────────────────────────
export function Persona({ position, rotation = 0, sentada = false, escala = 1 }: { position: V3; rotation?: number; sentada?: boolean; escala?: number }) {
  const m = useMat();
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={escala}>
      {sentada ? (
        <>
          <mesh position={[0, 0.8, 0]} material={m.figura} castShadow>
            <capsuleGeometry args={[0.18, 0.42, 4, 10]} />
          </mesh>
          <Caja p={[0.22, 0.5, 0]} s={[0.45, 0.16, 0.34]} m={m.figura} />
          <Caja p={[0.42, 0.25, 0]} s={[0.12, 0.5, 0.3]} m={m.figura} />
          <mesh position={[0, 1.27, 0]} material={m.figura} castShadow>
            <sphereGeometry args={[0.11, 14, 12]} />
          </mesh>
        </>
      ) : (
        <>
          {[0.1, -0.1].map((z) => (
            <mesh key={z} position={[0, 0.47, z]} material={m.figura} castShadow>
              <capsuleGeometry args={[0.075, 0.78, 4, 8]} />
            </mesh>
          ))}
          <mesh position={[0, 1.18, 0]} scale={[0.75, 1, 1]} material={m.figura} castShadow>
            <capsuleGeometry args={[0.2, 0.42, 4, 10]} />
          </mesh>
          {[0.25, -0.25].map((z) => (
            <mesh key={'b' + z} position={[0, 1.08, z]} material={m.figura} castShadow>
              <capsuleGeometry args={[0.055, 0.5, 4, 8]} />
            </mesh>
          ))}
          <mesh position={[0, 1.62, 0]} material={m.figura} castShadow>
            <sphereGeometry args={[0.11, 14, 12]} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** Persona en silla de ruedas (accesibilidad). */
export function PersonaSillaRuedas({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  const m = useMat();
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {[0.3, -0.3].map((z) => (
        <mesh key={z} position={[-0.1, 0.32, z]} material={m.aceroOscuro} castShadow>
          <torusGeometry args={[0.3, 0.025, 8, 24]} />
        </mesh>
      ))}
      <Caja p={[0, 0.5, 0]} s={[0.45, 0.05, 0.5]} m={m.aceroOscuro} />
      <Caja p={[-0.24, 0.75, 0]} s={[0.04, 0.5, 0.5]} m={m.aceroOscuro} />
      <Persona position={[-0.05, 0.05, 0]} sentada />
    </group>
  );
}

// ───────────────────────────── Árbol ─────────────────────────────
export function Arbol({ position, tipo = 'verde', escala = 1, semilla = 1, cazuela = false }: { position: V3; tipo?: 'verde' | 'lapacho' | 'seco'; escala?: number; semilla?: number; cazuela?: boolean }) {
  const m = useMat();
  const copa = tipo === 'lapacho' ? m.follajeLapacho : tipo === 'seco' ? m.follajeSeco : m.follaje;
  const bolas = useMemo(() => {
    const r = aleatorio(semilla * 97 + 3);
    const n = tipo === 'seco' ? 4 : 9;
    return Array.from({ length: n }, (_, i) => {
      const centro = i < 2;
      const ang = r() * Math.PI * 2, d = centro ? r() * 0.4 : 0.8 + r() * 1.0;
      const s = (tipo === 'seco' ? 0.55 : centro ? 1.5 : 0.85) + r() * 0.55;
      return {
        p: [Math.cos(ang) * d, (centro ? 4.3 : 3.5) + r() * 1.3, Math.sin(ang) * d] as V3,
        s: [s * (0.95 + r() * 0.3), s * (0.8 + r() * 0.25), s * (0.95 + r() * 0.3)] as V3,
        rot: r() * Math.PI * 2, v: Math.floor(r() * 3),
      };
    });
  }, [semilla, tipo]);
  return (
    <group position={position}>
      {cazuela && (
        <>
          <Caja p={[0, 0.005, 0]} s={[1.3, 0.02, 1.3]} m={m.aceroOscuro} sombra={false} />
          <Caja p={[0, 0.012, 0]} s={[1.1, 0.02, 1.1]} m={m.tierra} sombra={false} />
        </>
      )}
      <group scale={escala}>
        <mesh position={[0, 1.6, 0]} rotation={[0.03, 0, 0.04]} material={m.tronco} castShadow>
          <cylinderGeometry args={[0.09, 0.19, 3.3, 10]} />
        </mesh>
        {([[0.32, 3.3, 0.1, 0.2, -0.6], [-0.3, 3.35, -0.15, -0.3, 0.6], [0.05, 3.5, 0.34, 0.75, 0.1]] as const).map(([x, y, z, rx, rz], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[rx, 0, rz]} material={m.tronco} castShadow>
            <cylinderGeometry args={[0.035, 0.08, 1.6, 6]} />
          </mesh>
        ))}
        {bolas.map((b, i) => (
          <mesh key={i} position={b.p} scale={b.s} rotation={[0, b.rot, 0]} geometry={geoCopa(b.v)} material={copa} castShadow receiveShadow />
        ))}
      </group>
    </group>
  );
}

// ───────────────────────────── Luminaria ─────────────────────────────
/** Luminaria de calle. `haciaZ` = sentido hacia la calzada (+1 o -1). */
export function Luminaria({ position, tipo, haciaZ = -1 }: { position: V3; tipo: 'sodio' | 'led'; haciaZ?: 1 | -1 }) {
  const m = useMat();
  const h = tipo === 'sodio' ? 8 : 7;
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} material={tipo === 'sodio' ? m.hormigonOscuro : m.aceroOscuro} castShadow>
        <cylinderGeometry args={[tipo === 'sodio' ? 0.09 : 0.07, tipo === 'sodio' ? 0.14 : 0.1, h, 10]} />
      </mesh>
      <mesh position={[0, (h - 0.2) / 2, haciaZ * 1.42]} material={m.conoLuz}>
        <cylinderGeometry args={[0.2, 4.4, h - 0.2, 24, 1, true]} />
      </mesh>
      <Caja p={[0, h - 0.05, (haciaZ * 1.3) / 2]} s={[0.08, 0.08, 1.3]} m={tipo === 'sodio' ? m.aceroOxidado : m.aceroOscuro} />
      {tipo === 'sodio' ? (
        <Caja p={[0, h - 0.15, haciaZ * 1.4]} s={[0.35, 0.18, 0.6]} m={m.ledSodio} />
      ) : (
        <>
          <Caja p={[0, h - 0.02, haciaZ * 1.45]} s={[0.32, 0.08, 0.75]} m={m.aceroOscuro} />
          <Caja p={[0, h - 0.07, haciaZ * 1.45]} s={[0.26, 0.02, 0.65]} m={m.ledCalido} sombra={false} />
        </>
      )}
    </group>
  );
}

/** Cartel plano con texto (material del grupo actual, recortable en el comparador). */
export function Cartel({ texto, color = '#ffffff', fondo = '#1d3b6e', ancho, alto, position, rotation, px = 64 }: { texto: string; color?: string; fondo?: string; ancho: number; alto: number; position: V3; rotation?: V3; px?: number }) {
  const w = Math.round((ancho / alto) * px);
  const mat = useCartel(texto, color, fondo, Math.max(64, w), px);
  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <planeGeometry args={[ancho, alto]} />
    </mesh>
  );
}

/** Hace "crecer" su contenido desde el suelo al montarse (transición antes/después). */
export function Aparecer({ children, retardo = 0, duracion = 0.9 }: { children: ReactNode; retardo?: number; duracion?: number }) {
  const ref = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    if (t0.current === null) t0.current = clock.elapsedTime;
    const k = Math.min(1, Math.max(0, (clock.elapsedTime - t0.current - retardo) / duracion));
    const e = 1 - Math.pow(1 - k, 3);
    g.scale.set(1, Math.max(0.001, e), 1);
    g.visible = k > 0;
  });
  return <group ref={ref} scale={[1, 0.001, 1]}>{children}</group>;
}
