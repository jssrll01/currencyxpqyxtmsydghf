export function convert(amount, from, to, rates) {
  const a = rates[from];
  const b = rates[to];
  if (!(a > 0) || !(b > 0)) return NaN;
  return (amount / a) * b;
}
export function rateBetween(from, to, rates) {
  return convert(1, from, to, rates);
}
export function staleness(ts) {
  const days = (Date.now() - ts) / 864e5;
  if (days < 7) return { level: 'fresh', label: 'Up to date', days };
  if (days < 30) return { level: 'aging', label: 'Getting old', days };
  return { level: 'stale', label: 'Outdated', days };
}
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Real series from stored rate snapshots when 3+ exist; otherwise a deterministic indicative series.
export function sparkSeries(from, to, rates, snapshots) {
  const real = (snapshots || [])
    .map((s) => (s.v && s.v[from] > 0 && s.v[to] > 0 ? s.v[to] / s.v[from] : null))
    .filter((v) => v);
  const cur = rateBetween(from, to, rates);
  if (real.length >= 3) {
    if (Number.isFinite(cur) && real[real.length - 1] !== cur) real.push(cur);
    return { values: real, indicative: false };
  }
  const rnd = mulberry32(hashStr(from + to));
  const arr = [cur];
  let v = cur;
  for (let i = 1; i < 30; i++) {
    v = v * (1 + (rnd() - 0.5) * 0.012);
    arr.unshift(v);
  }
  return { values: arr, indicative: true };
}
export function percentChange(values) {
  if (!values || values.length < 2) return 0;
  const a = values[0];
  const b = values[values.length - 1];
  return a ? ((b - a) / a) * 100 : 0;
}
