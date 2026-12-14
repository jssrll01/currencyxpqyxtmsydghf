// Deterrent only: browsers cannot be fully locked down, but this blocks the common paths.
export function installLockdown() {
  const elOf = (t) => (t && t.nodeType === 1 ? t : t && t.parentElement);
  const editable = (t) => {
    const el = elOf(t);
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  };
  const onCtx = (e) => { e.preventDefault(); };
  const onKey = (e) => {
    const k = e.key || '';
    const lk = k.toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    const fKey = /^F([1-9]|1[0-2])$/.test(k) && k !== 'F5';
    const dev =
      (ctrl && e.shiftKey && ['i', 'j', 'c', 'k'].includes(lk)) ||
      (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(lk)) ||
      (ctrl && lk === 'u');
    const zoom = ctrl && ['+', '-', '=', '_', '0'].includes(k);
    if (fKey || dev || zoom) { e.preventDefault(); e.stopPropagation(); }
  };
  const onSelect = (e) => { if (!editable(e.target)) e.preventDefault(); };
  const onDrag = (e) => { e.preventDefault(); };
  const onGesture = (e) => { e.preventDefault(); };
  const onWheel = (e) => { if (e.ctrlKey) e.preventDefault(); };
  const onTouch = (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); };

  document.addEventListener('contextmenu', onCtx);
  window.addEventListener('keydown', onKey, true);
  document.addEventListener('selectstart', onSelect);
  document.addEventListener('dragstart', onDrag);
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, onGesture));
  window.addEventListener('wheel', onWheel, { passive: false });
  document.addEventListener('touchmove', onTouch, { passive: false });

  return () => {
    document.removeEventListener('contextmenu', onCtx);
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('selectstart', onSelect);
    document.removeEventListener('dragstart', onDrag);
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.removeEventListener(n, onGesture));
    window.removeEventListener('wheel', onWheel);
    document.removeEventListener('touchmove', onTouch);
  };
}
