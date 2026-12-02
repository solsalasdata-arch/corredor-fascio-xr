import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { T, MEDIO_LARGO, ESQUINA_OESTE, ESQUINA_ESTE } from '../../config/trazado';
import { useEscena } from '../../store/useEscena';
import { aleatorio } from '../util/geometria';
import { PLAZA_ASCENSOR } from './AscensorUrbano';
import { lienzo, textura } from '../util/texturas';

const COLORES = ['#d8cfc0', '#c9b9a3', '#b9b3aa', '#e2ddd3', '#a89482', '#cfc6b8', '#9fa4a6', '#c7a98b', '#e6e1d6'];
const TOLDOS = ['#3e4a52', '#6b2e2e', '#2f4a3a', '#4a4036', '#5b5f63'];
const RUBROS = ['FARMACIA', 'PANADERÍA', 'KIOSCO', 'ÓPTICA', 'LIBRERÍA', 'FERRETERÍA', 'ROTISERÍA', 'BAZAR', 'CAFÉ', 'ZAPATERÍA', 'VERDULERÍA', 'HELADERÍA', 'CONSULTORIO', 'INDUMENTARIA', 'ELECTRO', 'MUEBLERÍA'];

interface Edificio {
  x: number; ancho: number; alto: number; pisos: number; color: string; lado: 1 | -1;
  rubro: string; toldo: string | null; semilla: number;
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
    // ventanas
    for (const [x, y, vw, vh] of ventanas) {
      ctx.fillStyle = '#e9e5dc';
      ctx.fillRect(x - 4, y - 4, vw + 8, vh + 10);
      const g = ctx.createLinearGradient(x, y, x + vw, y + vh);
      g.addColorStop(0, '#59697a');
      g.addColorStop(1, '#2a333d');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, vw, vh);
      ctx.fillStyle = '#d6d2c8';
      ctx.fillRect(x + vw / 2 - 1.5, y, 3, vh);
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
  const tramos: [number, number][] = [
    [-MEDIO_LARGO, ESQUINA_OESTE - T.calleTransversal.veredas],
    [ESQUINA_ESTE + T.calleTransversal.veredas, MEDIO_LARGO],
  ];
  let n = 0;
  for (const lado of [1, -1] as const)
    for (const [a, b] of tramos) {
      let x = a;
      while (x < b - 3) {
        let ancho = Math.min(b - x, 7 + Math.floor(r() * 7));
        // Plaza del Ascensor Urbano (vereda norte, junto a calle Lamadrid): sin edificios.
        if (lado < 0 && x < PLAZA_ASCENSOR.x1 && x + ancho > PLAZA_ASCENSOR.x0) {
          if (x < PLAZA_ASCENSOR.x0) ancho = PLAZA_ASCENSOR.x0 - x;
          else { x = PLAZA_ASCENSOR.x1; continue; }
        }
        const pisos = 1 + Math.floor(r() * (lado > 0 ? 3 : 4));
        lista.push({
          x: x + ancho / 2, ancho, pisos, alto: 4.2 + pisos * 3.1 + 0.6, lado,
          color: COLORES[Math.floor(r() * COLORES.length)], rubro: RUBROS[n % RUBROS.length],
          toldo: r() < 0.45 ? TOLDOS[Math.floor(r() * TOLDOS.length)] : null, semilla: 100 + n,
        });
        n++;
        x += ancho;
      }
    }
  return lista;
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
  return (
    <group name="fachadas">
      {datos.map(({ e, mats }, i) => {
        const z = e.lado * (T.lineaFachada + P / 2);
        return (
          <group key={i}>
            <mesh position={[e.x, e.alto / 2, z]} material={mats} castShadow receiveShadow>
              <boxGeometry args={[e.ancho - 0.04, e.alto, P]} />
            </mesh>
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
