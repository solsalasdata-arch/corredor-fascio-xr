import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { T, MEDIO_LARGO, LAMADRID, tramos as tramosVereda } from '../../config/trazado';
import { useEscena } from '../../store/useEscena';
import { aleatorio } from '../util/geometria';
import { texHormigon, texLadrilloVisto, texPiedraBola } from '../util/texturas';
import { lienzo, textura } from '../util/texturas';
import { useMat } from '../util/materiales';
import { Caja } from './Elementos';

const COLORES = ['#d8cfc0', '#c9b9a3', '#b9b3aa', '#e2ddd3', '#a89482', '#cfc6b8', '#9fa4a6', '#c7a98b', '#e6e1d6'];
const TOLDOS = ['#3e4a52', '#6b2e2e', '#2f4a3a', '#4a4036', '#5b5f63'];
const RUBROS = ['FARMACIA', 'PANADERÍA', 'KIOSCO', 'ÓPTICA', 'LIBRERÍA', 'FERRETERÍA', 'ROTISERÍA', 'BAZAR', 'CAFÉ', 'ZAPATERÍA', 'VERDULERÍA', 'HELADERÍA', 'CONSULTORIO', 'INDUMENTARIA', 'ELECTRO', 'MUEBLERÍA'];

interface Edificio {
  x: number; ancho: number; alto: number; pisos: number; color: string; lado: 1 | -1;
  rubro: string; toldo: string | null; semilla: number;
  /** 'torreon' = torreón circular almenado en la esquina; 'balcones' = losa + baranda por piso; 'rejas' = reja en ventanas. */
  detalle?: 'torreon' | 'balcones' | 'rejas';
}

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
    const conRejas = e.detalle === 'rejas' || (e.detalle !== 'balcones' && e.detalle !== 'torreon' && e.pisos <= 2);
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
    // planta baja comercial: vidriera + cartel
    ctx.fillStyle = '#3a3f44';
    ctx.fillRect(0.3 * PX, h - pb, w - 0.6 * PX, pb);
    const vg = ctx.createLinearGradient(0, h - pb + 1.2 * PX, 0, h);
    vg.addColorStop(0, '#6f8494');
    vg.addColorStop(1, '#1f262c');
    ctx.fillStyle = vg;
    ctx.fillRect(0.6 * PX, h - pb + 1.25 * PX, w - 1.2 * PX, pb - 1.3 * PX);
    ctx.fillStyle = '#2b2f33';
    for (let x = 0.6 * PX; x < w - 0.6 * PX; x += 2.4 * PX) ctx.fillRect(x, h - pb + 1.25 * PX, 4, pb);
    ctx.fillStyle = '#f2efe8';
    ctx.fillRect(0.6 * PX, h - pb + 0.15 * PX, w - 1.2 * PX, 0.95 * PX);
    ctx.fillStyle = '#23272b';
    ctx.font = `bold ${Math.round(0.62 * PX)}px Inter, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.rubro, w / 2, h - pb + 0.65 * PX);
  });
  const emisivo = lienzo(w, h, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcf8a';
    for (const [x, y, vw, vh] of ventanas) if (r() < 0.55) ctx.fillRect(x, y, vw, vh);
    ctx.fillStyle = '#ffe2b0';
    ctx.fillRect(0.6 * PX, h - pb + 1.25 * PX, w - 1.2 * PX, pb - 1.3 * PX);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0.6 * PX, h - pb + 0.15 * PX, w - 1.2 * PX, 0.95 * PX);
  });
  return { map: textura(color), emissiveMap: textura(emisivo) };
}

function generar(): Edificio[] {
  const r = aleatorio(2024);
  const lista: Edificio[] = [];
  // Solo vereda SUR: el borde norte es un balcón abierto sobre la barranca (sin edificios).
  const v = T.veredasTransversales;
  const tramos = tramosVereda('sur').map(([a, b]) => [a > -MEDIO_LARGO ? a + v : a, b < MEDIO_LARGO ? b - v : b] as [number, number]);
  const xGastro = LAMADRID.x + 72; // referencia: frente gastronómico de Av. Fascio 1076
  let n = 0;
  for (const lado of [1] as const)
    for (const [a, b] of tramos) {
      let x = a;
      while (x < b - 3) {
        let ancho = Math.min(b - x, 7 + Math.floor(r() * 7));
        // Edificios de referencia del relevamiento 900–1108 (Fascio): torreón en Lamadrid, moderno 5 pisos, gastronómico 1076.
        const cercaLam = x < LAMADRID.x + 6 && x + ancho > LAMADRID.x - 6;
        const moderno = x <= 20 && x + ancho > 10 && r() < 0.4;
        lista.push({
          x: x + ancho / 2, ancho, pisos: moderno ? 5 : 1 + Math.floor(r() * 3), alto: moderno ? 4.2 + 5 * 3.1 + 0.6 : 4.2 + (1 + Math.floor(r() * 3)) * 3.1 + 0.6, lado,
          color: COLORES[Math.floor(r() * COLORES.length)], rubro: x <= xGastro && x + ancho > xGastro ? 'GASTRONOMÍA · FASCIO 1076' : cercaLam ? 'EDIFICIO HISTÓRICO' : RUBROS[n % RUBROS.length],
          toldo: x <= xGastro && x + ancho > xGastro ? '#3a2a20' : r() < 0.45 ? TOLDOS[Math.floor(r() * TOLDOS.length)] : null, semilla: 100 + n,
          detalle: cercaLam ? 'torreon' : moderno ? 'balcones' : 'rejas',
        });
        n++;
        x += ancho;
      }
    }
  return lista;
}

const tPiedra = texPiedraBola(), tLadrillo = texLadrilloVisto(), tHorm = texHormigon();

/** Torreón circular almenado de la esquina Gral. Lamadrid (edificio histórico 986–1000). */
function TorreonLamadrid({ x, lado }: { x: number; lado: 1 | -1 }) {
  const m = useMemo(() => ({
    piedra: new THREE.MeshStandardMaterial({ ...tPiedra, roughness: 0.95 }),
    ladrillo: new THREE.MeshStandardMaterial({ ...tLadrillo, roughness: 0.9 }),
    hormigon: new THREE.MeshStandardMaterial({ ...tHorm, roughness: 0.9 }),
  }), []);
  const z = lado * (T.lineaFachada + 0.6);
  const R = 2.6, H = 15;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, H / 2, 0]} material={m.piedra} castShadow receiveShadow>
        <cylinderGeometry args={[R, R + 0.3, H, 18]} />
      </mesh>
      <mesh position={[0, H + 0.45, 0]} material={m.hormigon} castShadow>
        <cylinderGeometry args={[R + 0.25, R + 0.25, 0.9, 18]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <mesh key={i} position={[Math.cos(a) * (R + 0.05), H + 1.15, Math.sin(a) * (R + 0.05)]} material={m.ladrillo} castShadow><boxGeometry args={[0.9, 0.8, 0.4]} /></mesh>;
      })}
      <mesh position={[0, 9, R + 0.02]} material={m.hormigon}>
        <boxGeometry args={[0.9, 1.6, 0.15]} />
      </mesh>
    </group>
  );
}

/** Fachadas comerciales sobrias de fondo, generadas proceduralmente. */
export function Fachadas() {
  const horario = useEscena((s) => s.horario);
  const edificios = useMemo(generar, []);
  const datos = useMemo(
    () =>
      edificios.map((e) => {
        const { map, emissiveMap } = texturasFachada(e);
        const frente = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.85 });
        const resto = new THREE.MeshStandardMaterial({ color: e.color, roughness: 0.9 });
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
            {e.detalle === 'torreon' && <TorreonLamadrid x={e.x} lado={e.lado} />}
            {e.detalle === 'balcones' &&
              Array.from({ length: e.pisos }, (_, p) => {
                const y = 4.2 + p * 3.1 + 2.8;
                return (
                  <group key={p}>
                    <Caja p={[e.x, y, e.lado * (T.lineaFachada + 0.9)]} s={[e.ancho - 0.8, 0.12, 1.8]} m={m.hormigon} sombra={false} />
                    {Array.from({ length: Math.floor((e.ancho - 1) / 1.1) }, (_, k) => (
                      <Caja key={k} p={[e.x - (e.ancho - 1.8) / 2 + k * 1.1, y + 0.45, e.lado * (T.lineaFachada + 1.68)]} s={[0.05, 0.9, 0.05]} m={m.aceroOscuro} sombra={false} />
                    ))}
                  </group>
                );
              })}
            {e.toldo && (
              <mesh position={[e.x, 3.7, e.lado * (T.lineaFachada - 0.6)]} rotation={[e.lado * -0.35, 0, 0]} castShadow>
                <boxGeometry args={[e.ancho - 1.2, 0.05, 1.3]} />
                <meshStandardMaterial color={e.toldo} roughness={0.9} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
