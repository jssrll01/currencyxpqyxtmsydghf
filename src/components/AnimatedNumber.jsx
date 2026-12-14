import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({ value, format, duration = 520, className = '' }) {
  const target = Number.isFinite(value) ? value : 0;
  const [shown, setShown] = useState(target);
  const [bump, setBump] = useState(0);
  const from = useRef(target);
  const raf = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setBump((b) => b + 1);
  }, [target]);

  useEffect(() => {
    const start = from.current;
    if (document.documentElement.dataset.motion !== 'full' || start === target) {
      from.current = target;
      setShown(target);
      return undefined;
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const v = start + (target - start) * (1 - Math.pow(1 - p, 3));
      from.current = v;
      setShown(v);
      if (p < 1) raf.current = requestAnimationFrame(step);
      else from.current = target;
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  return (
    <span className={className}>
      <span key={bump} className="num-bump">{format ? format(shown) : String(shown)}</span>
    </span>
  );
}
