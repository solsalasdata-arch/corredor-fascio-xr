import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { T, MEDIO_LARGO, tramos as tramosVereda } from '../../config/trazado';
import { useEscena } from '../../store/useEscena';
import { aleatorio } from '../util/geometria';
import { lienzo, texRevoque, textura } from '../util/texturas';
import { useMat } from '../util/materiales';
import { Arbol, Caja } from './Elementos';

const COLORES = ['#d8cfc0', '#c9b9a3', '#b9b3aa', '#e2ddd3', '#a89482', '#cfc6b8', '#9fa4a6', '#c7a98b', '#e6e1d6'];
const TOLDOS = ['#3e4a52', '#6b2e2e', '#2f4a3a', '#4a4036', '#5b5f63'];
const RUBROS = ['FARMACIA', 'PANADERÍA', 'KIOSCO', 'ÓPTICA', 'LIBRERÍA', 'FERRETERÍA', 'ROTISERÍA', 'BAZAR', 'CAFÉ', 'ZAPATERÍA', 'VERDULERÍA', 'HELADERÍA', 'CONSULTORIO', 'INDUMENTARIA', 'ELECTRO', 'MUEBLERÍA'];

type Detalle = 'marquesina' | 'rejas' | 'columnas' | 'historica' | 'arcos' | 'institucional' | 'balcones' | 'gastro';

interface Edificio {
  x: number; ancho: number; alto: number; pisos: number; color: string; lado: 1 | -1;
  rubro: string; toldo: string | null; semilla: number;
  /** Numeración municipal sobre Av. Fascio (se pinta junto a la puerta). */
  numero?: number;
  /** Planta baja residencial (puerta y ventanas con reja) en lugar de vidriera comercial. */
  vivienda?: boolean;
  /** Rasgo arquitectónico modelado en 3D sobre el frente. */
  detalle?: Detalle;
}

let REVOQUE: ReturnType<typeof texRevoque> | null = null;
const PX = 28; // píxeles por metro en las texturas de fachada

function texturasFachada(e: Edificio) {
  const w = Math.round(e.ancho * PX), h = Math.round(e.alto * PX);
  const r = aleatorio(e.semilla);
  const pb = 4.2 * PX; // planta baja
  const ventanas: [number, number, number, number][] = [];
  const nVent = Math.max(1, Math.round(e.ancho / 3.2));
  const paso = w / nVent;
  for (let piso = 0; piso < e.pisos; piso++) {
    const y0 = h - pb - (piso + 1) * 3.1 * PX;
    for (let i = 0; i < nVent; i++) ventanas.push([i * paso + paso * 0.22, y0 + 0.9 * PX, paso * 0.56, 1.6 * PX]);
  }
  const color = lienzo(w, h, (ctx) => {
    ctx.fillStyle = e.color;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h * 0.04; i++) {
      ctx.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() * 0.05})`;
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
    // manchas de humedad / suciedad abajo
    const grad = ctx.createLinearGradient(0, h - pb - 40, 0, h);
    grad.addColorStop(0, 'rgba(60,50,40,0)');
    grad.addColorStop(1, 'rgba(60,50,40,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - pb - 40, w, pb + 40);
    // cornisa y molduras por piso
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, w, 0.35 * PX);
    for (let piso = 0; piso < e.pisos; piso++) ctx.fillRect(0, h - pb - (piso + 1) * 3.1 * PX + 2.95 * PX, w, 4);
    // ventanas (con reja fina en plantas residenciales)
    const conRejas = !!e.vivienda && e.detalle !== 'balcones';
    for (const [x, y, vw, vh] of ventanas) {
      ctx.fillStyle = '#e9e5dc';
      ctx.fillRect(x - 4, y - 4, vw + 8, vh + 10);
      const g = ctx.createLinearGradient(x, y, x + vw, y + vh);
      g.addColorStop(0, '#59697a');
      g.addColorStop(1, '#2a333d');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, vw, vh);
      if (conRejas) {
        ctx.strokeStyle = 'rgba(35,38,42,0.9)';
        ctx.lineWidth = 3;
        for (let k = 0; k <= 4; k++) {
          const bx = x + (vw * k) / 4;
          ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y + vh); ctx.stroke();
        }
        ctx.strokeRect(x, y, vw, vh);
      } else {
        ctx.fillStyle = '#d6d2c8';
        ctx.fillRect(x + vw / 2 - 1.5, y, 3, vh);
      }
      if (r() < 0.4) { ctx.fillStyle = 'rgba(200,190,170,0.85)'; ctx.fillRect(x, y, vw, vh * (0.3 + r() * 0.5)); }
    }
    const y0 = h - pb;
    if (e.vivienda) {
      // planta baja residencial: zócalo, puerta de madera/hierro y ventanas con reja (o arcos de casona)
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, h - 0.7 * PX, w, 0.7 * PX);
      const n = Math.max(2, Math.round(e.ancho / 3.4));
      const paso = w / n;
      const iPuerta = Math.floor(n / 2);
      for (let i = 0; i < n; i++) {
        const cx = i * paso + paso / 2;
        const puerta = i === iPuerta;
        const vw = puerta ? 1.3 * PX : Math.min(1.7 * PX, paso * 0.6), vh = puerta ? 2.7 * PX : 1.9 * PX;
        const vy = puerta ? h - vh : h - 1.0 * PX - vh;
        ctx.fillStyle = '#ece8df';
        if (e.detalle === 'arcos') { ctx.beginPath(); ctx.arc(cx, vy, vw / 2 + 5, Math.PI, 0); ctx.fill(); }
        ctx.fillRect(cx - vw / 2 - 5, vy - (e.detalle === 'arcos' ? 0 : 5), vw + 10, vh + 5);
        ctx.fillStyle = puerta ? '#3d2c22' : '#2f3a45';
        if (e.detalle === 'arcos') { ctx.beginPath(); ctx.arc(cx, vy, vw / 2, Math.PI, 0); ctx.fill(); }
        ctx.fillRect(cx - vw / 2, vy, vw, vh);
        if (!puerta) {
          ctx.strokeStyle = e.detalle === 'columnas' ? '#2a4f8f' : 'rgba(30,33,37,0.95)';
          ctx.lineWidth = 3;
          for (let k = 0; k <= 5; k++) { const bx = cx - vw / 2 + (vw * k) / 5; ctx.beginPath(); ctx.moveTo(bx, vy); ctx.lineTo(bx, vy + vh); ctx.stroke(); }
          ctx.strokeRect(cx - vw / 2, vy, vw, vh);
        }
      }
      if (e.numero) {
        const cx = iPuerta * paso + paso / 2 + 1.25 * PX;
        ctx.fillStyle = '#20324a';
        ctx.fillRect(cx - 0.42 * PX, h - 2.3 * PX, 0.84 * PX, 0.4 * PX);
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.round(0.3 * PX)}px Inter, Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(e.numero), cx, h - 2.1 * PX);
      }
    } else {
      // planta baja comercial: vidriera + cartel
      const gastro = e.detalle === 'gastro';
      ctx.fillStyle = gastro ? '#4a3527' : '#3a3f44';
      ctx.fillRect(0.3 * PX, y0, w - 0.6 * PX, pb);
      const vg = ctx.createLinearGradient(0, y0 + 1.2 * PX, 0, h);
      vg.addColorStop(0, gastro ? '#3b4650' : '#6f8494');
      vg.addColorStop(1, gastro ? '#14181c' : '#1f262c');
      ctx.fillStyle = vg;
      ctx.fillRect(0.6 * PX, y0 + 1.25 * PX, w - 1.2 * PX, pb - 1.3 * PX);
      ctx.fillStyle = gastro ? '#5b4130' : '#2b2f33';
      for (let x = 0.6 * PX; x < w - 0.6 * PX; x += (gastro ? 1.5 : 2.4) * PX) ctx.fillRect(x, y0 + 1.25 * PX, gastro ? 7 : 4, pb);
      ctx.fillStyle = gastro ? '#a2543a' : e.detalle === 'marquesina' ? '#a3261f' : '#f2efe8';
      ctx.fillRect(0.6 * PX, y0 + 0.15 * PX, w - 1.2 * PX, 0.95 * PX);
      ctx.fillStyle = gastro || e.detalle === 'marquesina' ? '#f6f1e8' : '#23272b';
      ctx.font = `bold ${Math.round(0.58 * PX)}px Inter, Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.numero ? `${e.rubro} · ${e.numero}` : e.rubro, w / 2, y0 + 0.65 * PX, w - 1.6 * PX);
    }
  });
  const emisivo = lienzo(w, h, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcf8a';
    for (const [x, y, vw, vh] of ventanas) if (r() < 0.55) ctx.fillRect(x, y, vw, vh);
    if (!e.vivienda) {
      ctx.fillStyle = '#ffe2b0';
      ctx.fillRect(0.6 * PX, h - pb + 1.25 * PX, w - 1.2 * PX, pb - 1.3 * PX);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0.6 * PX, h - pb + 0.15 * PX, w - 1.2 * PX, 0.95 * PX);
    }
  });
  return { map: textura(color), bumpMap: textura(color, false), emissiveMap: textura(emisivo) };
}

interface Lote { n: number; ancho: number; pisos: number; color: string; rubro?: string; detalle?: Detalle; toldo?: string }

/**
 * Secuencia relevada en Street View, de Este (Balcarce) a Oeste (Senador Pérez).
 * `n` = numeración municipal, `ancho` = frente en metros (se ajusta al largo real de la cuadra).
 * Sin `rubro` el lote es una vivienda (planta baja con puerta y rejas).
 */
const CUADRA_900: Lote[] = [
  { n: 900, ancho: 14, pisos: 1, color: '#d9d2c4', rubro: 'ALMACÉN', detalle: 'marquesina' },
  { n: 912, ancho: 9, pisos: 0, color: '#d8cfc0', detalle: 'rejas' },
  { n: 918, ancho: 8, pisos: 0, color: '#c9b9a3', detalle: 'rejas' },
  { n: 926, ancho: 9, pisos: 1, color: '#e2ddd3', detalle: 'rejas' },
  { n: 934, ancho: 13, pisos: 1, color: '#f1eee8', detalle: 'columnas' },
  { n: 944, ancho: 9, pisos: 0, color: '#cfc6b8', detalle: 'rejas' },
  { n: 954, ancho: 9, pisos: 1, color: '#c7a98b', detalle: 'rejas' },
  { n: 962, ancho: 10, pisos: 1, color: '#b9b3aa', rubro: 'FARMACIA' },
  { n: 972, ancho: 10, pisos: 1, color: '#e6e1d6', detalle: 'rejas' },
  { n: 978, ancho: 8, pisos: 0, color: '#a89482', detalle: 'rejas' },
  { n: 986, ancho: 16, pisos: 1, color: '#e4dccb', detalle: 'historica' },
];
const CUADRA_1000: Lote[] = [
  { n: 1020, ancho: 14, pisos: 0, color: '#e0d3b8', detalle: 'arcos' },
  { n: 1030, ancho: 9, pisos: 1, color: '#cfc6b8', detalle: 'rejas' },
  { n: 1036, ancho: 12, pisos: 3, color: '#d7d9da', rubro: 'OFICINAS', detalle: 'balcones' },
  { n: 1042, ancho: 16, pisos: 1, color: '#3f6fa3', detalle: 'institucional' },
  { n: 1054, ancho: 9, pisos: 0, color: '#d8cfc0', detalle: 'rejas' },
  { n: 1062, ancho: 10, pisos: 1, color: '#b9b3aa', rubro: 'LIBRERÍA' },
  { n: 1076, ancho: 15, pisos: 0, color: '#8a6a52', rubro: 'RESTAURANTE', detalle: 'gastro', toldo: '#9c4f36' },
  { n: 1090, ancho: 10, pisos: 1, color: '#e2ddd3', detalle: 'rejas' },
  { n: 1098, ancho: 18, pisos: 0, color: '#c9c2b4', rubro: 'KIOSCO · DESPENSA' },
];

function generar(): Edificio[] {
  const r = aleatorio(2024);
  const lista: Edificio[] = [];
  // Solo vereda SUR: el borde norte es un balcón abierto sobre la barranca (sin edificios).
  const v = T.veredasTransversales;
  const tramos = tramosVereda('sur').map(([a, b]) => [a > -MEDIO_LARGO ? a + v : a, b < MEDIO_LARGO ? b - v : b] as [number, number]);
  let n = 0;
  for (const [a, b] of tramos) {
    const cuadra = a < 50 && b > 50 ? CUADRA_900 : a < -80 && b > -80 ? CUADRA_1000 : null;
    if (cuadra) {
      const k = (b - a) / cuadra.reduce((t, l) => t + l.ancho, 0);
      let x = b;
      for (const l of cuadra) {
        const ancho = l.ancho * k;
        // viviendas y casonas: planta baja alta + planta alta; el resto, planta baja + pisos
        lista.push({
          x: x - ancho / 2, ancho, pisos: l.pisos, alto: 4.2 + l.pisos * 3.1 + 0.6, lado: 1, color: l.color,
          rubro: l.rubro ?? '', vivienda: !l.rubro, numero: l.n, detalle: l.detalle, toldo: l.toldo ?? null, semilla: 100 + n++,
        });
        x -= ancho;
      }
      continue;
    }
    let x = a;
    while (x < b - 3) {
      const ancho = Math.min(b - x, 7 + Math.floor(r() * 7));
      const pisos = Math.floor(r() * 3);
      lista.push({
        x: x + ancho / 2, ancho, pisos, alto: 4.2 + pisos * 3.1 + 0.6, lado: 1,
        color: COLORES[Math.floor(r() * COLORES.length)], rubro: RUBROS[n % RUBROS.length],
        toldo: r() < 0.45 ? TOLDOS[Math.floor(r() * TOLDOS.length)] : null, semilla: 100 + n++,
      });
      x += ancho;
    }
  }
  return lista;
}

const MAT = {
  blanco: new THREE.MeshStandardMaterial({ color: '#f2efe9', roughness: 0.8 }),
  rojoMarquesina: new THREE.MeshStandardMaterial({ color: '#a3261f', roughness: 0.6 }),
  rejaAzul: new THREE.MeshStandardMaterial({ color: '#2a4f8f', roughness: 0.5, metalness: 0.5 }),
  reja: new THREE.MeshStandardMaterial({ color: '#23262a', roughness: 0.5, metalness: 0.6 }),
  terracota: new THREE.MeshStandardMaterial({ color: '#a2543a', roughness: 0.85 }),
  madera: new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.8 }),
  teja: new THREE.MeshStandardMaterial({ color: '#8f4a34', roughness: 0.9 }),
};

/** Reja de frente: barrotes verticales con dos planchuelas. */
function Reja({ x0, x1, z, alto, m }: { x0: number; x1: number; z: number; alto: number; m: THREE.Material }) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.16));
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(x0 + ((x1 - x0) * i) / (n - 1), alto / 2, z);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [n, x0, x1, z, alto]);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, n]} material={m} castShadow>
        <boxGeometry args={[0.025, alto, 0.025]} />
      </instancedMesh>
      {[0.12, alto - 0.12].map((y) => <Caja key={y} p={[(x0 + x1) / 2, y, z]} s={[x1 - x0, 0.04, 0.04]} m={m} sombra={false} />)}
    </group>
  );
}

/** Rasgos 3D de cada frente relevado (marquesina, columnas, rejas, balcones, cenefa…). */
function Rasgos({ e, hormigon }: { e: Edificio; hormigon: THREE.Material }) {
  const F = T.lineaFachada, x0 = e.x - e.ancho / 2, x1 = e.x + e.ancho / 2;
  const columnas = (m: THREE.Material, paso: number) => {
    const n = Math.max(2, Math.round((e.ancho - 1.6) / paso) + 1);
    const hCol = e.alto - 1.1;
    return (
      <>
        {Array.from({ length: n }, (_, i) => (
          <mesh key={i} position={[x0 + 0.8 + ((e.ancho - 1.6) * i) / (n - 1), hCol / 2, F - 0.42]} material={m} castShadow>
            <cylinderGeometry args={[0.24, 0.28, hCol, 14]} />
          </mesh>
        ))}
        <Caja p={[e.x, hCol + 0.3, F - 0.4]} s={[e.ancho - 0.3, 0.6, 0.85]} m={m} />
        <Caja p={[e.x, e.alto + 0.12, F - 0.3]} s={[e.ancho - 0.1, 0.24, 0.9]} m={m} />
      </>
    );
  };
  switch (e.detalle) {
    case 'marquesina':
      return (
        <>
          <Caja p={[e.x, 3.75, F - 0.85]} s={[e.ancho - 0.2, 0.45, 1.7]} m={MAT.rojoMarquesina} />
          <Caja p={[e.x, e.alto + 0.15, F + 0.1]} s={[e.ancho, 0.3, 0.5]} m={hormigon} />
        </>
      );
    case 'columnas':
      return <>{columnas(MAT.blanco, 2.6)}<Reja x0={x0 + 0.3} x1={x1 - 0.3} z={F - 0.9} alto={1.5} m={MAT.rejaAzul} /></>;
    case 'institucional':
      return (
        <>
          {columnas(MAT.blanco, 2.9)}
          <mesh position={[e.x, e.alto + 0.95, F - 0.3]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.9, 1]} material={MAT.blanco} castShadow>
            <cylinderGeometry args={[e.ancho * 0.36, e.ancho * 0.36, 0.9, 3]} />
          </mesh>
          <Caja p={[e.x, 0.2, F - 0.75]} s={[e.ancho * 0.5, 0.4, 1.3]} m={hormigon} />
        </>
      );
    case 'historica':
      return (
        <>
          <Reja x0={x0 + 0.2} x1={x1 - 0.2} z={F - 1.0} alto={1.9} m={MAT.reja} />
          {[x0 + 0.2, e.x, x1 - 0.2].map((x) => <Caja key={x} p={[x, 1.05, F - 1.0]} s={[0.35, 2.1, 0.35]} m={hormigon} />)}
          <Caja p={[e.x, 4.25, F - 0.25]} s={[e.ancho - 0.1, 0.22, 0.6]} m={MAT.blanco} />
          <Caja p={[e.x, e.alto + 0.12, F - 0.25]} s={[e.ancho, 0.3, 0.7]} m={MAT.blanco} />
          {/* Mirador de esquina con remate almenado */}
          <mesh position={[x0 + 1.9, (e.alto + 2.2) / 2, F + 0.3]} material={MAT.blanco} castShadow>
            <cylinderGeometry args={[1.7, 1.7, e.alto + 2.2, 16]} />
          </mesh>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return <Caja key={i} p={[x0 + 1.9 + Math.cos(a) * 1.6, e.alto + 2.45, F + 0.3 + Math.sin(a) * 1.6]} s={[0.5, 0.5, 0.5]} m={MAT.blanco} />;
          })}
        </>
      );
    case 'arcos':
      return (
        <>
          <Caja p={[e.x, e.alto + 0.1, F - 0.25]} s={[e.ancho + 0.1, 0.18, 1.1]} m={MAT.teja} rot={[0.22, 0, 0]} />
          <Reja x0={x0 + 0.3} x1={x1 - 0.3} z={F - 0.8} alto={1.1} m={MAT.reja} />
        </>
      );
    case 'balcones':
      return (
        <>
          {Array.from({ length: e.pisos }, (_, p) => {
            const y = 4.2 + p * 3.1 + 0.75;
            return (
              <group key={p}>
                <Caja p={[e.x, y, F - 0.55]} s={[e.ancho - 0.8, 0.14, 1.1]} m={hormigon} />
                <group position={[0, y + 0.07, 0]}><Reja x0={x0 + 0.45} x1={x1 - 0.45} z={F - 1.07} alto={1.0} m={MAT.reja} /></group>
              </group>
            );
          })}
        </>
      );
    case 'gastro':
      return (
        <>
          <Caja p={[e.x, e.alto - 0.45, F - 0.12]} s={[e.ancho - 0.1, 0.9, 0.3]} m={MAT.terracota} />
          {Array.from({ length: Math.floor(e.ancho / 0.5) }, (_, i) => (
            <Caja key={i} p={[x0 + 0.3 + i * 0.5, 3.3, F - 0.75]} s={[0.09, 0.09, 1.5]} m={MAT.madera} />
          ))}
          {[x0 + 0.3, x1 - 0.3].map((x) => <Caja key={x} p={[x, 1.65, F - 1.45]} s={[0.12, 3.3, 0.12]} m={MAT.madera} />)}
          <Caja p={[e.x, 3.3, F - 1.45]} s={[e.ancho - 0.6, 0.12, 0.12]} m={MAT.madera} />
        </>
      );
    default:
      return null;
  }
}

/** Fachadas comerciales sobrias de fondo, generadas proceduralmente. */
export function Fachadas() {
  const horario = useEscena((s) => s.horario);
  const edificios = useMemo(generar, []);
  const datos = useMemo(
    () =>
      edificios.map((e) => {
        const { map, bumpMap, emissiveMap } = texturasFachada(e);
        // el propio dibujo del frente da el relieve: vanos y vidrieras hundidos, marcos y molduras salientes
        const frente = new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2.2, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.88 });
        const rev = (REVOQUE ??= texRevoque());
        const resto = new THREE.MeshStandardMaterial({ color: e.color, map: rev.map, bumpMap: rev.bumpMap, bumpScale: 1.2, roughness: 0.94 });
        const mats = [resto, resto, resto, resto, resto, resto];
        mats[e.lado > 0 ? 5 : 4] = frente;
        return { e, mats, frente };
      }),
    [edificios],
  );
  useEffect(() => {
    datos.forEach((d) => (d.frente.emissiveIntensity = horario === 'tarde' ? 0.9 : horario === 'dorada' ? 0.25 : 0));
  }, [horario, datos]);
  const P = T.profundidadManzana;
  const m = useMat();
  return (
    <group name="fachadas">
      {datos.map(({ e, mats }, i) => {
        const z = e.lado * (T.lineaFachada + P / 2);
        return (
          <group key={i}>
            <mesh position={[e.x, e.alto / 2, z]} material={mats} castShadow receiveShadow>
              <boxGeometry args={[e.ancho - 0.04, e.alto, P]} />
            </mesh>
            <Rasgos e={e} hormigon={m.hormigon} />
            {e.toldo && (
              <mesh position={[e.x, 3.7, e.lado * (T.lineaFachada - 0.6)]} rotation={[e.lado * -0.35, 0, 0]} castShadow>
                <boxGeometry args={[e.ancho - 1.2, 0.05, 1.3]} />
                <meshStandardMaterial color={e.toldo} roughness={0.9} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* Árboles en cazuelas frente a las viviendas (912–954 y cuadra del 1000) */}
      {edificios.filter((e) => e.numero && e.detalle === 'rejas').map((e, i) => (
        <Arbol key={e.numero} position={[e.x + 1.2, T.alturaCordon, T.medioAnchoCalzada + 0.75]} tipo="verde" escala={0.62 + (i % 3) * 0.06} semilla={40 + i} cazuela />
      ))}
    </group>
  );
}
