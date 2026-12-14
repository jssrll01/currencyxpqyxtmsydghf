import { haptic } from '../lib/haptics.js';

// options: [{ value, label, icon? }]
export default function Segmented({ value, options, onChange, label }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className="segmented" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--i': idx }}>
      <span className="seg-thumb" />
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className="seg-btn" onClick={() => { if (o.value !== value) { haptic(); onChange(o.value); } }}>
          {o.icon ? <o.icon size={16} aria-hidden="true" /> : null}
          {o.label}
        </button>
      ))}
    </div>
  );
}
