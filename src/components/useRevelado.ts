import { useEffect, useRef } from 'react';

/** Revelado vertical suave al entrar en pantalla (IntersectionObserver, sin dependencias). */
export function useRevelado() {
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = raiz.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>('.lp-rev');
    if (!('IntersectionObserver' in window)) return;
    const alto = window.innerHeight;
    els.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < alto && r.bottom > 0) el.classList.add('lp-visible'); });
    root.classList.add('lp-anim');
    const io = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lp-visible'); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return raiz;
}
