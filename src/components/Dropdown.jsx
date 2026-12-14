import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { useTransitionMount } from '../hooks/hooks.js';
import { haptic } from '../lib/haptics.js';

// options: [{ value, label }]
export default function Dropdown({ value, options, onChange, label, placeholder = 'Select', icon: Icon, block = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btn = useRef(null);
  const menu = useRef(null);
  const { mounted, visible } = useTransitionMount(open, 180);
  const current = options.find((o) => o.value === value);

  const toggle = () => {
    if (open) { setOpen(false); return; }
    if (!btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const h = Math.min(options.length * 44 + 12, 280);
    const below = window.innerHeight - r.bottom;
    const up = below < h + 16 && r.top > below;
    const width = Math.max(r.width, 200);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    setPos({ left, width, up, top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined });
    setOpen(true);
    haptic();
  };
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    window.addEventListener('resize', close);
    return () => window.removeEventListener('resize', close);
  }, [open]);
  useEffect(() => {
    if (open && visible && menu.current) {
      const el = menu.current.querySelector('[aria-selected="true"]') || menu.current.querySelector('button');
      if (el) el.focus();
    }
  }, [open, visible]);
  const onKey = (e) => {
    const items = [...menu.current.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); const n = items[Math.min(items.length - 1, i + 1)]; if (n) n.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); const n = items[Math.max(0, i - 1)]; if (n) n.focus(); }
    else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); if (btn.current) btn.current.focus(); }
  };
  return (
    <>
      <button ref={btn} type="button" className={`dd-trigger ${block ? 'dd-block' : ''} ${className}`} aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={toggle}>
        <span className="dd-label">
          {Icon ? <Icon size={16} aria-hidden="true" /> : null}
          <span className="truncate">{current ? current.label : placeholder}</span>
        </span>
        <ChevronDown className="chev" size={16} aria-hidden="true" />
      </button>
      {mounted && pos && createPortal(
        <>
          <div className="dd-catch" onClick={() => setOpen(false)} />
          <div ref={menu} role="listbox" aria-label={label} onKeyDown={onKey} className={`dd-menu ${pos.up ? 'up' : ''} ${visible ? 'in' : ''}`} style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}>
            {options.map((o) => (
              <button
                key={String(o.value)}
                type="button"
                role="option"
                aria-selected={o.value === value}
                className="dd-opt"
                onClick={() => { onChange(o.value); setOpen(false); if (btn.current) btn.current.focus(); }}
              >
                <span>{o.label}</span>
                {o.value === value ? <Check size={16} aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  );
}
