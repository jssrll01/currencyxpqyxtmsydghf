import { forwardRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { haptic } from '../lib/haptics.js';

export function useRipple() {
  return useCallback((e) => {
    const el = e.currentTarget;
    if (!el || document.documentElement.dataset.motion !== 'full') return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 1.3;
    const s = document.createElement('span');
    s.className = 'ripple-dot';
    s.style.width = size + 'px';
    s.style.height = size + 'px';
    s.style.left = e.clientX - r.left - size / 2 + 'px';
    s.style.top = e.clientY - r.top - size / 2 + 'px';
    el.appendChild(s);
    setTimeout(() => s.remove(), 650);
  }, []);
}

const Button = forwardRef(function Button(
  { variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, loading = false, block = false, className = '', children, onClick, onPointerDown, disabled, ...rest },
  ref
) {
  const ripple = useRipple();
  const cls = ['btn', `btn-${variant}`, size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', block ? 'btn-block' : '', className].filter(Boolean).join(' ');
  return (
    <button
      ref={ref}
      type="button"
      className={cls}
      disabled={loading || disabled}
      onPointerDown={(e) => { ripple(e); if (onPointerDown) onPointerDown(e); }}
      onClick={(e) => { haptic(); if (onClick) onClick(e); }}
      {...rest}
    >
      {loading ? <Loader2 size={18} className="spin" aria-hidden="true" /> : Icon ? <Icon size={18} aria-hidden="true" /> : null}
      {children}
      {IconRight ? <IconRight size={18} aria-hidden="true" /> : null}
    </button>
  );
});
export default Button;

export function IconButton({ icon: Icon, label, variant = 'ghost', className = '', ...rest }) {
  return <Button variant={variant} size="md" className={`btn-icon ${className}`} aria-label={label} title={label} {...rest}>{Icon ? <Icon size={20} aria-hidden="true" /> : null}</Button>;
}
