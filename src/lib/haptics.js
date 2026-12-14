let enabled = true;
export function setHaptics(v) { enabled = !!v; }
export function haptic(kind = 'tap') {
  if (!enabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(kind === 'success' ? [12, 40, 12] : kind === 'warn' ? [30] : 8);
  } catch (e) { /* ignore */ }
}
