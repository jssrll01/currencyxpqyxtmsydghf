import { useEffect, useState } from 'react';

export function useTransitionMount(open, ms = 260) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let t;
    let raf;
    if (open) {
      setMounted(true);
      raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setVisible(true)); });
    } else {
      setVisible(false);
      t = setTimeout(() => setMounted(false), ms);
    }
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [open, ms]);
  return { mounted, visible };
}

let locks = 0;
export function useBodyLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    locks++;
    document.body.style.overflow = 'hidden';
    return () => {
      locks = Math.max(0, locks - 1);
      if (!locks) document.body.style.overflow = '';
    };
  }, [active]);
}

// Returns true briefly on first mount so each page can show its skeleton.
export function useBoot(ms = 320) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const wait = document.documentElement.dataset.motion === 'off' ? 0 : ms;
    const t = setTimeout(() => setLoading(false), wait);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function stagger(i, max = 12) {
  return { '--i': Math.min(i, max) };
}
