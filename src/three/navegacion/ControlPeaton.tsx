import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { T, MEDIO_LARGO } from '../../config/trazado';
import { PLAZA_ASCENSOR } from '../escena/AscensorUrbano';
import { useEscena } from '../../store/useEscena';
import { suave } from '../util/geometria';
import { alturaPiso, waypointPendiente, waypointPorId, yawHacia } from './waypoints';
import type { Waypoint } from '../../config/propuestaConfig';
import { ignorarAtajo } from '../../ui/atajos';

/**
 * Modo 1: peatón a escala 1:1. Arrastrar para mirar, WASD / flechas para caminar
 * (Shift = correr). En tablet se usa el joystick en pantalla.
 */
/** En el simulador de visor la cámara va a 1,68 m, la altura de ojos de un pasajero de pie. */
const alturaOjos = () => (useEscena.getState().simVR ? 1.68 : T.alturaOjos);

export function ControlPeaton() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const wp = useEscena((s) => s.waypoint);
  const st = useRef({ pos: new THREE.Vector3(), yaw: 0, pitch: 0 });
  const anim = useRef<{ p0: THREE.Vector3; p1: THREE.Vector3; y0: number; y1: number; q0: number; q1: number; k: number } | null>(null);
  const teclas = useRef(new Set<string>());

  const irA = (w: Waypoint, instantaneo = false) => {
    const lim = T.lineaFachada - 0.35;
    const p1 = new THREE.Vector3(
      Math.max(-MEDIO_LARGO + 5, Math.min(MEDIO_LARGO - 5, w.posicion[0])), 0, Math.max(PLAZA_ASCENSOR.z0 + 0.6, Math.min(lim, w.posicion[2])),
    );
    const obj = new THREE.Vector3(...w.objetivo);
    const yaw1 = yawHacia(p1, obj);
    const ojo = alturaOjos() + alturaPiso(p1.x, p1.z, useEscena.getState().estado);
    const pitch1 = Math.atan2(obj.y - ojo, Math.hypot(obj.x - p1.x, obj.z - p1.z));
    const s = st.current;
    if (instantaneo) { s.pos.copy(p1); s.yaw = yaw1; s.pitch = pitch1; return; }
    let y0 = s.yaw;
    while (yaw1 - y0 > Math.PI) y0 += 2 * Math.PI;
    while (yaw1 - y0 < -Math.PI) y0 -= 2 * Math.PI;
    anim.current = { p0: s.pos.clone(), p1, y0, y1: yaw1, q0: s.pitch, q1: pitch1, k: 0 };
  };

  useEffect(() => {
    const w = waypointPendiente() ?? waypointPorId('refugio');
    const s = st.current;
    s.pos.set(camera.position.x, 0, camera.position.z);
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    s.yaw = e.y;
    s.pitch = Math.max(-1.2, Math.min(1.2, e.x));
    irA(w);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const w = waypointPendiente();
    if (w) irA(w);
  }, [wp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = gl.domElement;
    let arrastrando = false, lx = 0, ly = 0;
    const down = (e: PointerEvent) => { arrastrando = true; lx = e.clientX; ly = e.clientY; };
    const move = (e: PointerEvent) => {
      if (!arrastrando) return;
      const s = st.current;
      s.yaw += (e.clientX - lx) * 0.0042;
      s.pitch = Math.max(-1.2, Math.min(1.2, s.pitch + (e.clientY - ly) * 0.0042));
      lx = e.clientX; ly = e.clientY;
      anim.current = null;
    };
    const up = () => { arrastrando = false; };
    const kd = (e: KeyboardEvent) => { if (!ignorarAtajo(e)) teclas.current.add(e.code); };
    const ku = (e: KeyboardEvent) => teclas.current.delete(e.code);
    const blur = () => teclas.current.clear();
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blur);
    el.style.touchAction = 'none';
    el.focus();
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
    };
  }, [gl]);

  useFrame((_, dt) => {
    const s = st.current;
    const a = anim.current;
    if (a) {
      a.k = Math.min(1, a.k + dt / 1.4);
      const e = suave(a.k);
      s.pos.lerpVectors(a.p0, a.p1, e);
      s.yaw = a.y0 + (a.y1 - a.y0) * e;
      s.pitch = a.q0 + (a.q1 - a.q0) * e;
      if (a.k >= 1) anim.current = null;
    } else {
      const k = teclas.current;
      const joy = useEscena.getState().joystick;
      let fwd = joy.y, der = joy.x;
      if (k.has('KeyW') || k.has('ArrowUp')) fwd += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) fwd -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) der += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) der -= 1;
      if (k.has('KeyQ')) s.yaw += dt * 1.5;
      if (k.has('KeyE')) s.yaw -= dt * 1.5;
      const v = (k.has('ShiftLeft') || k.has('ShiftRight') ? 4.5 : 2.0) * dt;
      if (fwd || der) {
        const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
        s.pos.x += (-sy * fwd + cy * der) * v;
        s.pos.z += (-cy * fwd - sy * der) * v;
        s.pos.x = Math.max(-MEDIO_LARGO + 5, Math.min(MEDIO_LARGO - 5, s.pos.x));
        const enPlaza = s.pos.x > PLAZA_ASCENSOR.x0 + 0.5 && s.pos.x < PLAZA_ASCENSOR.x1 - 0.5;
        s.pos.z = Math.max(enPlaza ? PLAZA_ASCENSOR.z0 + 0.6 : -T.lineaFachada + 0.35, Math.min(T.lineaFachada - 0.35, s.pos.z));
      }
    }
    const piso = alturaPiso(s.pos.x, s.pos.z, useEscena.getState().estado);
    const objetivoY = alturaOjos() + piso;
    camera.position.set(s.pos.x, camera.position.y + (objetivoY - camera.position.y) * Math.min(1, dt * 8), s.pos.z);
    if (a) camera.position.y = objetivoY;
    camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
  });
  return null;
}
