'use client';

import { useEffect, useRef, useState } from 'react';

// Counts a number up from 0 to `value` when it first shows.
// `format` turns the number into text (e.g. money formatting).
export default function CountUp({ value, duration = 900, format = (n) => String(Math.round(n)) }) {
  const [shown, setShown] = useState(0);
  const frame = useRef(null);

  useEffect(() => {
    const target = Number(value || 0);
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce || target === 0) {
      setShown(target);
      return;
    }

    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(target * eased);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [value, duration]);

  return <>{format(shown)}</>;
}
