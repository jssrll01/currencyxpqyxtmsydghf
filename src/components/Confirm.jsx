import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Modal } from './Modal.jsx';
import Button from './Button.jsx';

const Ctx = createContext(async () => false);

export function ConfirmProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState({});
  const resolver = useRef(null);
  const confirm = useCallback((opts = {}) => new Promise((resolve) => {
    if (resolver.current) resolver.current(false);
    resolver.current = resolve;
    setCfg(opts);
    setOpen(true);
  }), []);
  const done = (v) => {
    setOpen(false);
    const r = resolver.current;
    resolver.current = null;
    if (r) r(v);
  };
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal
        open={open}
        onClose={() => done(false)}
        title={cfg.title || 'Are you sure?'}
        footer={
          <div className="cluster confirm-actions">
            <Button variant="ghost" onClick={() => done(false)}>{cfg.cancelLabel || 'Cancel'}</Button>
            <Button variant={cfg.danger ? 'danger' : 'primary'} onClick={() => done(true)}>{cfg.confirmLabel || 'Confirm'}</Button>
          </div>
        }
      >
        <p className="muted">{cfg.message}</p>
      </Modal>
    </Ctx.Provider>
  );
}
// const ok = await confirm({ title, message, confirmLabel, danger })
export function useConfirm() { return useContext(Ctx); }
