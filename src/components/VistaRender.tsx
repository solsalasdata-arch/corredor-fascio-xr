import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './vistaRender.css';

/**
 * Vista fotorrealista: imágenes renderizadas con trazado de rayos (Blender Cycles, `scripts/render/`).
 * El panorama 360° se mira arrastrando, moviendo el celular (giroscopio) o dentro de los anteojos (WebXR VR).
 * Pesa como una foto: funciona en cualquier celular.
 */

const BASE = import.meta.env.BASE_URL + 'render/';
const TOMAS = [
  { id: '360', titulo: '360° en la parada', src: BASE + 'parada-360.webp', pano: true },
  { id: 'anden', titulo: 'Andén', src: BASE + 'render-anden.webp', pano: false },
  { id: 'calle', titulo: 'Desde la calle', src: BASE + 'render-parada.webp', pano: false },
] as const;

type Toma = (typeof TOMAS)[number]['id'];

/** Orientación del dispositivo → cuaternión de cámara (mismo cálculo que el antiguo DeviceOrientationControls de three). */
const zee = new THREE.Vector3(0, 0, 1);
const q0 = new THREE.Quaternion();
const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
const euler = new THREE.Euler();
function orientar(q: THREE.Quaternion, alpha: number, beta: number, gamma: number, orient: number) {
  euler.set(beta, alpha, -gamma, 'YXZ');
  q.setFromEuler(euler);
  q.multiply(q1);
  q.multiply(q0.setFromAxisAngle(zee, -orient));
}

function Panorama({ src }: { src: string }) {
  const lienzo = useRef<HTMLDivElement>(null);
  const [cargando, setCargando] = useState(true);
  const [giro, setGiro] = useState<'no' | 'disponible' | 'activo'>(() => ('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches ? 'disponible' : 'no'));
  const [vr, setVr] = useState(false);
  const ctl = useRef<{ activarGiro: () => void; entrarVR: () => void } | null>(null);

  useEffect(() => {
    const cont = lienzo.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(cont.clientWidth, cont.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local');
    cont.appendChild(renderer.domElement);
    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(70, cont.clientWidth / cont.clientHeight, 0.1, 200);
    const geo = new THREE.SphereGeometry(50, 96, 48);
    geo.scale(-1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({ color: '#888' });
    const esfera = new THREE.Mesh(geo, mat);
    escena.add(esfera);
    new THREE.TextureLoader().load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      mat.map = t;
      mat.color.set('#fff');
      mat.needsUpdate = true;
      setCargando(false);
    });

    // Mirada: arrastrar (yaw/pitch), rueda o pellizco (zoom)
    // arranca mirando el refugio (centro del equirectangular)
    let yaw = Math.PI / 2, pitch = 0, arrastre: { x: number; y: number } | null = null, dist0 = 0;
    const toques = new Map<number, { x: number; y: number }>();
    const usarGiro = { on: false, a: 0, b: 0, g: 0 };
    const abajo = (e: PointerEvent) => { toques.set(e.pointerId, { x: e.clientX, y: e.clientY }); arrastre = { x: e.clientX, y: e.clientY }; cont.setPointerCapture(e.pointerId); };
    const mover = (e: PointerEvent) => {
      if (!toques.has(e.pointerId)) return;
      toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (toques.size === 2) {
        const [p, q] = [...toques.values()];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist0) camara.fov = THREE.MathUtils.clamp(camara.fov * (dist0 / d), 35, 95);
        dist0 = d;
        camara.updateProjectionMatrix();
        return;
      }
      if (!arrastre || usarGiro.on) return;
      const k = (camara.fov / cont.clientHeight) * (Math.PI / 180);
      yaw += (e.clientX - arrastre.x) * k;
      pitch = THREE.MathUtils.clamp(pitch + (e.clientY - arrastre.y) * k, -1.45, 1.45);
      arrastre = { x: e.clientX, y: e.clientY };
    };
    const arriba = (e: PointerEvent) => { toques.delete(e.pointerId); if (toques.size < 2) dist0 = 0; if (!toques.size) arrastre = null; };
    const rueda = (e: WheelEvent) => { e.preventDefault(); camara.fov = THREE.MathUtils.clamp(camara.fov + e.deltaY * 0.03, 35, 95); camara.updateProjectionMatrix(); };
    cont.addEventListener('pointerdown', abajo);
    cont.addEventListener('pointermove', mover);
    cont.addEventListener('pointerup', arriba);
    cont.addEventListener('pointercancel', arriba);
    cont.addEventListener('wheel', rueda, { passive: false });
    const orientacion = (e: DeviceOrientationEvent) => { if (e.alpha == null) return; usarGiro.a = e.alpha; usarGiro.b = e.beta ?? 0; usarGiro.g = e.gamma ?? 0; };
    const redimensionar = () => { renderer.setSize(cont.clientWidth, cont.clientHeight); camara.aspect = cont.clientWidth / cont.clientHeight; camara.updateProjectionMatrix(); };
    addEventListener('resize', redimensionar);

    ctl.current = {
      activarGiro: async () => {
        const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
        if (DOE.requestPermission && (await DOE.requestPermission().catch(() => 'denied')) !== 'granted') return;
        addEventListener('deviceorientation', orientacion);
        usarGiro.on = true;
        setGiro('activo');
      },
      entrarVR: async () => {
        const s = await navigator.xr?.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }).catch(() => null);
        if (!s) return;
        // En los anteojos la esfera se centra en la cabeza (altura de ojos de pie)
        esfera.position.set(0, 0, 0);
        await renderer.xr.setSession(s);
      },
    };
    navigator.xr?.isSessionSupported('immersive-vr').then(setVr).catch(() => setVr(false));

    const rad = THREE.MathUtils.degToRad;
    renderer.setAnimationLoop(() => {
      if (usarGiro.on) orientar(camara.quaternion, rad(usarGiro.a), rad(usarGiro.b), rad(usarGiro.g), rad((screen.orientation?.angle as number) ?? 0));
      else camara.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      renderer.render(escena, camara);
    });
    return () => {
      renderer.setAnimationLoop(null);
      removeEventListener('resize', redimensionar);
      removeEventListener('deviceorientation', orientacion);
      renderer.xr.getSession()?.end().catch(() => {});
      mat.map?.dispose(); mat.dispose(); geo.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, [src]);

  return (
    <div className="vr360" ref={lienzo} aria-label="Panorama 360° de la parada: arrastrá para mirar alrededor">
      {cargando && <p className="vr360-aviso">Cargando el panorama…</p>}
      <div className="vr360-botones">
        {giro === 'disponible' && <button type="button" onClick={() => ctl.current?.activarGiro()}>Mover el celular para mirar</button>}
        {vr && <button type="button" onClick={() => ctl.current?.entrarVR()}>Ver en los anteojos (VR)</button>}
      </div>
      <p className="vr360-ayuda">{giro === 'activo' ? 'Mové el celular para mirar alrededor' : 'Arrastrá para mirar alrededor'}</p>
    </div>
  );
}

export default function VistaRender({ onVolver }: { onVolver: () => void }) {
  const [toma, setToma] = useState<Toma>(() => (new URLSearchParams(location.search).get('toma') as Toma) || '360');
  const actual = TOMAS.find((t) => t.id === toma) ?? TOMAS[0];
  return (
    <main className="vrender">
      <header className="vrender-barra">
        <button type="button" className="vrender-volver" onClick={onVolver}>← Volver</button>
        <nav aria-label="Tomas">
          {TOMAS.map((t) => (
            <button key={t.id} type="button" aria-pressed={t.id === toma} onClick={() => setToma(t.id)}>{t.titulo}</button>
          ))}
        </nav>
      </header>
      {actual.pano ? <Panorama src={actual.src} /> : <img className="vrender-foto" src={actual.src} alt={`Render fotorrealista: ${actual.titulo}`} />}
      <p className="vrender-pie">Render con trazado de rayos del modelo 3D · Representación ilustrativa de la propuesta</p>
    </main>
  );
}
