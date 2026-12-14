// Trim trailing zeros, keep within the 15-char amount limit used by the converter state.
export function trimNum(n, d = 8) {
  if (!Number.isFinite(n)) return '';
  const v = Math.min(Math.max(n, 0), 99999999999999);
  let s = v.toFixed(d);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s.length > 15) s = s.slice(0, 15).replace(/\.$/, '');
  return s || '0';
}

// Safe arithmetic evaluator for the calculator keypad (no eval).
export function evalExpr(src) {
  const toks = String(src)
    .replace(/\u2212/g, '-')
    .replace(/\u00d7/g, '*')
    .replace(/\u00f7/g, '/')
    .match(/\d+\.?\d*|\.\d+|[-+*/]/g);
  if (!toks) return NaN;
  while (toks.length && /^[-+*/]$/.test(toks[toks.length - 1])) toks.pop();
  if (!toks.length) return NaN;
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '*' || t === '/') {
      const a = out.pop();
      const b = Number(toks[++i]);
      if (typeof a !== 'number' || !Number.isFinite(b)) return NaN;
      if (t === '/' && b === 0) return NaN;
      out.push(t === '*' ? a * b : a / b);
    } else {
      out.push(/^[-+]$/.test(t) ? t : Number(t));
    }
  }
  let acc = out[0];
  if (typeof acc !== 'number') return NaN;
  for (let i = 1; i < out.length; i += 2) {
    const b = out[i + 1];
    if (typeof b !== 'number') return NaN;
    acc = out[i] === '+' ? acc + b : acc - b;
  }
  return acc;
}
