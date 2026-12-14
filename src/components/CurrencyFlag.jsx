import { getCurrency } from '../data/currencies.js';
import { hashStr } from '../lib/convert.js';

// Emoji-free flag badge: ISO country code on a tonal disc.
export default function CurrencyFlag({ code, size = 36 }) {
  const c = getCurrency(code);
  return (
    <span className={`flag tone-${hashStr(code) % 3}`} style={{ '--s': size + 'px' }} aria-hidden="true">
      {c.country}
    </span>
  );
}
