import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useBodyLock, useTransitionMount } from '../hooks/hooks.js';

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function Layer({ open, onClose, variant, title, footer, children }) {
  const labelId = useId();
  const { mounted, visible } = useTransitionMount(open, 340);
  const panel = useRef(null);
  const prev = useRef(null);
  const drag = useRef(null);
  useBodyLock(mounted);

  useEffect(() => {
    if (open) {
      prev.current = document.activeElement;
      const t = setTimeout(() => { if (panel.current) panel.current.focus(); }, 60);
      return () => clearTimeout(t);
    }
    if (prev.current && prev.current.focus) {
      try { prev.current.focus(); } catch (e) { /* ignore */ }
      prev.current = null;
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (e.key === 'Escape' && onClose) onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  if (!mounted) return null;
  const isSheet = variant === 'sheet';

  const onKeyDown = (e) => {
    if (e.key !== 'Tab' || !panel.current || !panel.current.contains(e.target)) return;
    const f = [...panel.current.querySelectorAll(FOCUSABLE)];
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const onDown = (e) => {
    drag.current = { y: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (panel.current) panel.current.style.transition = 'none';
  };
  const onMove = (e) => {
    if (!drag.current || !panel.current) return;
    const dy = Math.max(0, e.clientY - drag.current.y);
    drag.current.dy = dy;
    panel.current.style.transform = `translate3d(0,${dy}px,0)`;
  };
  const onUp = () => {
    if (!drag.current || !panel.current) return;
    const dy = drag.current.dy;
    drag.current = null;
    panel.current.style.transition = '';
    panel.current.style.transform = '';
    if (dy > 110 && onClose) onClose();
  };

  return createPortal(
    <div className={`layer ${isSheet ? '' : 'modal-layer'} ${visible ? 'is-in' : ''}`}>
      <div className="backdrop" onClick={onClose} />
      <div ref={panel} className={isSheet ? 'sheet' : 'modal'} role="dialog" aria-modal="true" aria-labelledby={labelId} tabIndex={-1} onKeyDown={onKeyDown}>
        {isSheet && (
          <div className="grab-zone" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <div className="grabber" />
          </div>
        )}
        <div className="layer-head">
          <h2 id={labelId} className="layer-title">{title}</h2>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Close" onClick={onClose}><X size={20} aria-hidden="true" /></button>
        </div>
        <div className="layer-body">{children}</div>
        {footer ? <div className="layer-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

export function Modal(props) { return <Layer variant="modal" {...props} />; }
export function Sheet(props) { return <Layer variant="sheet" {...props} />; }
