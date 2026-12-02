import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { propuestaConfig } from '../../config/propuestaConfig';
import { T } from '../../config/trazado';
import { materiales, registrarExtra } from '../util/materiales';
import { Caja, Cartel } from '../escena/Elementos';

const W = 512, H = 896;
let pantalla: { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; mat: THREE.MeshStandardMaterial; ultimo: number } | null = null;

function crear() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.1, roughness: 0.25, metalness: 0 });
  registrarExtra('propuesta', mat);
  return { canvas, tex, mat, ultimo: -1 };
}

function dibujar(t: number) {
  const p = pantalla!;
  const ctx = p.canvas.getContext('2d')!;
  const cfg = propuestaConfig;
  const P = cfg.paletaCampana;
  ctx.fillStyle = '#060b14';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = P.primario;
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px Inter, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('PRÓXIMOS ARRIBOS', 24, 38);
  ctx.font = '22px Inter, Arial, sans-serif';
  ctx.fillText(cfg.nombreParada, 24, 74);
  const ahora = new Date();
  ctx.textAlign = 'right';
  ctx.font = 'bold 28px Inter, Arial, sans-serif';
  ctx.fillText(ahora.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }), W - 20, 38);
  ctx.fillStyle = Math.floor(t * 2) % 2 ? '#4dff7a' : '#1d6b33';
  ctx.beginPath();
  ctx.arc(W - 120, 74, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8ffd6';
  ctx.font = 'bold 18px Inter, Arial, sans-serif';
  ctx.fillText('EN VIVO', W - 20, 75);
  ctx.textAlign = 'left';

  cfg.lineasColectivo.forEach((l, i) => {
    const y = 108 + i * 100;
    ctx.fillStyle = i % 2 ? '#0c1524' : '#0f1b2e';
    ctx.fillRect(12, y, W - 24, 92);
    ctx.fillStyle = l.color;
    ctx.fillRect(24, y + 14, 84, 64);
    ctx.fillStyle = l.minutos === null ? '#0e1a2b' : '#fff';
    ctx.font = `bold ${l.linea.length > 2 ? 28 : 40}px Inter, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(l.linea, 66, y + 47);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb3c8';
    ctx.font = 'bold 17px Inter, Arial, sans-serif';
    ctx.fillText(l.minutos === null ? l.empresa.toUpperCase() : `LÍNEA ${l.linea} · ${l.empresa.toUpperCase()}`, 124, y + 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Inter, Arial, sans-serif';
    ctx.fillText(l.destino, 124, y + 46, W - 150);
    let tiempo: string;
    if (l.minutos === null) tiempo = l.textoFijo ?? '';
    else {
      const periodo = l.minutos * 60 + 30;
      const rest = l.minutos * 60 - (t % periodo);
      tiempo = rest <= 0 ? 'ARRIBANDO' : `${Math.ceil(rest / 60)} min`;
      if (l.nota) tiempo += ` · ${l.nota}`;
    }
    ctx.fillStyle = tiempo.startsWith('ARRIBANDO') ? '#4dff7a' : l.minutos === null ? P.secundario : '#ffb020';
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.fillText(tiempo, 124, y + 75, l.frecuenciaEscolar ? W - 250 : W - 150);
    if (l.frecuenciaEscolar) {
      ctx.fillStyle = '#1d6b33';
      ctx.fillRect(W - 120, y + 58, 96, 26);
      ctx.fillStyle = '#c8ffd6';
      ctx.font = 'bold 13px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREC. ESCOLAR', W - 72, y + 72);
      ctx.textAlign = 'left';
    }
  });

  // Mapa esquemático de recorridos
  const my = 520;
  ctx.fillStyle = '#0c1524';
  ctx.fillRect(12, my, W - 24, H - my - 60);
  ctx.fillStyle = '#9fb3c8';
  ctx.font = 'bold 20px Inter, Arial, sans-serif';
  ctx.fillText('MAPA DE RECORRIDOS', 28, my + 26);
  const rutas: [string, number[][]][] = [
    [cfg.lineasColectivo[0]?.color ?? '#f00', [[40, 640], [180, 640], [256, 600], [470, 600]]],
    [cfg.lineasColectivo[1]?.color ?? '#00f', [[60, 780], [180, 700], [256, 640], [330, 560]]],
    [cfg.lineasColectivo[2]?.color ?? '#0f0', [[256, 790], [256, 640], [400, 700], [470, 760]]],
    [cfg.lineasColectivo[3]?.color ?? '#ff0', [[256, 640], [300, 610], [330, 575]]],
  ];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [k, [c, pts]] of rutas.entries()) {
    ctx.strokeStyle = c;
    ctx.lineWidth = 7;
    ctx.setLineDash(cfg.lineasColectivo[k]?.minutos === null ? [10, 10] : []);
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const pulso = 10 + Math.sin(t * 4) * 3;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(256, 640, pulso, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Inter, Arial, sans-serif';
  ctx.fillText('USTED ESTÁ AQUÍ · FASCIO Y LAMADRID', 150, 800);
  ctx.fillStyle = P.secundario;
  ctx.fillRect(0, H - 52, W, 52);
  ctx.fillStyle = '#0e1a2b';
  ctx.font = 'bold 22px Inter, Arial, sans-serif';
  ctx.fillText('Frecuencia escolar · Carga USB · SOS 24 hs', 20, H - 25);
  p.tex.needsUpdate = true;
}

/** Material compartido de la pantalla de arribos (se redibuja 2 veces por segundo). */
export function usePantallaArribos() {
  pantalla ??= crear();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (Math.floor(t * 2) !== pantalla!.ultimo) {
      pantalla!.ultimo = Math.floor(t * 2);
      dibujar(t);
    }
  });
  return pantalla.mat;
}

/** Tótem de información: pantalla LED doble faz con arribos en tiempo real y mapa. */
export function PantallaArribos() {
  const m = materiales('propuesta');
  const mat = usePantallaArribos();
  const hc = T.alturaCordon;
  return (
    <group name="pantalla-arribos" position={[5.2, hc, T.cordonPropuesta + 0.8]}>
      <Caja p={[0, 0.06, 0]} s={[0.6, 0.12, 1.2]} m={m.hormigon} />
      <Caja p={[0, 1.5, 0]} s={[0.26, 2.9, 1.04]} m={m.aceroOscuro} />
      <Caja p={[0, 2.98, 0]} s={[0.3, 0.06, 1.08]} m={m.aceroPintado} />
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * 0.135, 1.75, 0]} rotation={[0, (s * Math.PI) / 2, 0]} material={mat}>
          <planeGeometry args={[0.9, 1.575]} />
        </mesh>
      ))}
      <Cartel texto="INFO TRANSPORTE" ancho={0.9} alto={0.13} position={[-0.136, 0.75, 0]} rotation={[0, -Math.PI / 2, 0]} fondo="#0A6CC2" />
      <Cartel texto="INFO TRANSPORTE" ancho={0.9} alto={0.13} position={[0.136, 0.75, 0]} rotation={[0, Math.PI / 2, 0]} fondo="#0A6CC2" />
    </group>
  );
}
