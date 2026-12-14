import { useCallback, useRef } from 'react';

export default function Slider({ value, min = 0, max = 100, step = 1, onChange, label, showValue = true, format }) {
  const track = useRef(null);
  const ratio = max > min ? (value - min) / (max - min) : 0;
  const setFromX = useCallback((x) => {
    if (!track.current) return;
    const r = track.current.getBoundingClientRect();
    let t = (x - r.left) / r.width;
    t = Math.min(1, Math.max(0, t));
    let v = min + t * (max - min);
    v = Math.round(v / step) * step;
    v = Math.min(max, Math.max(min, +v.toFixed(6)));
    if (v !== value) onChange(v);
  }, [min, max, step, value, onChange]);
  const onDown = (e) => { e.currentTarget.setPointerCapture(e.pointerId); setFromX(e.clientX); };
  const onMove = (e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromX(e.clientX); };
  const onKey = (e) => {
    let v = value;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v += step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v -= step;
    else if (e.key === 'Home') v = min;
    else if (e.key === 'End') v = max;
    else return;
    e.preventDefault();
    onChange(Math.min(max, Math.max(min, v)));
  };
  return (
    <div className="stack" style={{ '--gap': '0px' }}>
      {(label || showValue) && (
        <div className="slider-head">
          <span className="label">{label}</span>
          {showValue && <span className="slider-value">{format ? format(value) : value}</span>}
        </div>
      )}
      <div
        className="slider"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onKeyDown={onKey}
      >
        <div className="slider-track" ref={track} style={{ '--p': ratio * 100 + '%', '--r': ratio }}>
          <div className="slider-fill" />
          <div className="slider-thumb" />
        </div>
      </div>
    </div>
  );
}
