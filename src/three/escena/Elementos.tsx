import * as THREE from 'three';
import { forwardRef, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { cajaMundo, aleatorio } from '../util/geometria';
import { lienzo, textura } from '../util/texturas';
import { useEscena } from '../../store/useEscena';
import { desregistrarExtra, registrarExtra, useGrupo, useMat } from '../util/materiales';

type V3 = [number, number, number];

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
        {[1, -1].map((s) => (
          <Caja key={'f' + s} p={[0, 0.95, s * (W / 2 + 0.006)]} s={[L - 0.4, 0.28, 0.02]} m={franja} sombra={false} />
        ))}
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
        {ruedas.map((r, i) => (
          <group key={i} position={r}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.goma} castShadow>
              <cylinderGeometry args={[0.5, 0.5, 0.32, 20]} />
            </mesh>
            <mesh position={[0, 0, Math.sign(r[2]) * 0.17]} rotation={[Math.PI / 2, 0, 0]} material={m.llanta}>
              <cylinderGeometry args={[0.28, 0.28, 0.02, 16]} />
            </mesh>
          </group>
        ))}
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

export const Auto = forwardRef<THREE.Group, { pintura?: number; position?: V3; rotation?: V3; haz?: boolean }>(function Auto(
  { pintura = 0, position, rotation, haz = true },
  ref,
) {
  const m = useMat();
  const p = m.pinturas[pintura % m.pinturas.length];
  const ver = useEscena((s) => s.vehiculos);
  return (
    <group ref={ref} position={position} rotation={rotation} visible={ver}>
      {haz && <HazFaros x={2.16} />}
      <RoundedBox args={[4.3, 0.72, 1.78]} radius={0.12} smoothness={2} position={[0, 0.66, 0]} material={p} castShadow receiveShadow />
      <RoundedBox args={[2.3, 0.56, 1.58]} radius={0.1} smoothness={2} position={[-0.25, 1.28, 0]} material={m.vidrioOscuro} castShadow />
      <Caja p={[-0.25, 1.57, 0]} s={[1.9, 0.04, 1.5]} m={p} sombra={false} />
      {[0.6, -0.6].map((z) => (
        <Caja key={z} p={[2.16, 0.72, z]} s={[0.02, 0.12, 0.34]} m={m.faroBus} sombra={false} />
      ))}
      {[0.62, -0.62].map((z) => (
        <Caja key={'s' + z} p={[-2.16, 0.78, z]} s={[0.02, 0.12, 0.3]} m={m.stopBus} sombra={false} />
      ))}
      {([[1.35, 0.8], [1.35, -0.8], [-1.35, 0.8], [-1.35, -0.8]] as const).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.32, z]} rotation={[Math.PI / 2, 0, 0]} material={m.goma} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.22, 16]} />
        </mesh>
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
    const n = tipo === 'seco' ? 3 : 6;
    return Array.from({ length: n }, () => ({
      p: [(r() - 0.5) * 2.2, 3.6 + r() * 1.4, (r() - 0.5) * 2.2] as V3,
      s: (tipo === 'seco' ? 0.6 : 1.0) + r() * 0.6,
    }));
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
        <mesh position={[0, 1.6, 0]} material={m.tronco} castShadow>
          <cylinderGeometry args={[0.1, 0.17, 3.2, 8]} />
        </mesh>
        <mesh position={[0.3, 3.2, 0.1]} rotation={[0.2, 0, -0.6]} material={m.tronco} castShadow>
          <cylinderGeometry args={[0.05, 0.08, 1.4, 6]} />
        </mesh>
        {bolas.map((b, i) => (
          <mesh key={i} position={b.p} scale={b.s} material={copa} castShadow receiveShadow>
            <icosahedronGeometry args={[1, 1]} />
          </mesh>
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
