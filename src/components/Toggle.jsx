import { haptic } from '../lib/haptics.js';

export default function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      disabled={disabled}
      className={'toggle' + (checked ? ' on' : '')}
      onClick={() => { haptic(); onChange(!checked); }}
    >
      <span className="toggle-thumb" />
    </button>
  );
}
