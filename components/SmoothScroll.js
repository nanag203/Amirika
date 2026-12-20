'use client';

import { useEffect, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';

// useLayoutEffect warns on the server, so fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// Mounted once in the root layout. Does two small things:
// 1. Lenis smooth scrolling (you feel it with a mouse wheel; phones keep native touch scrolling)
// 2. A short GSAP fade-up of the page's content every time you open a page
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ duration: 1.1, allowNestedScroll: true });
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const main = document.querySelector('main');
    if (!main || !main.children.length) return;
    const tween = gsap.fromTo(
      main.children,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', clearProps: 'opacity,transform' }
    );
    return () => tween.kill();
  }, [pathname]);

  return null;
}
