import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const Ctx = createContext(null);
const noop = () => 0;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);
  const dismiss = useCallback((id) => {
    setItems((l) => l.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 220);
  }, []);
  const toast = useCallback((message, opts = {}) => {
    const id = ++idRef.current;
    const t = { id, message, type: opts.type || 'info', action: opts.action || null, leaving: false };
    setItems((l) => [...l.slice(-2), t]);
    const d = opts.duration !== undefined ? opts.duration : opts.action ? 6000 : 3200;
    if (d > 0) setTimeout(() => dismiss(id), d);
    return id;
  }, [dismiss]);
  const api = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}${t.leaving ? ' leaving' : ''}`} role={t.type === 'error' ? 'alert' : 'status'}>
            {t.type === 'success' ? <CheckCircle2 size={18} aria-hidden="true" /> : t.type === 'error' ? <AlertCircle size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
            <span className="grow">{t.message}</span>
            {t.action && (
              <button type="button" className="toast-action" onClick={() => { if (t.action.onClick) t.action.onClick(); dismiss(t.id); }}>
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={16} aria-hidden="true" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

// toast(message, { type: 'success' | 'error' | 'info', duration, action: { label, onClick } })
export function useToast() {
  const c = useContext(Ctx);
  return c ? c.toast : noop;
}
export function useToastApi() {
  return useContext(Ctx) || { toast: noop, dismiss: noop };
}
