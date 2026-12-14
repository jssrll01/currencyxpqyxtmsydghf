import { CODES } from '../data/currencies.js';

export function parseRatesJSON(text) {
  let obj;
  try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: 'That is not valid JSON.' }; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'Expected a JSON object of rates.' };
  const table = obj.rates && typeof obj.rates === 'object' ? obj.rates : obj;
  const base = String(obj.base || obj.base_code || 'USD').toUpperCase();
  const clean = {};
  let ignored = 0;
  for (const [k, v] of Object.entries(table)) {
    const code = k.toUpperCase();
    const n = Number(v);
    if (CODES.has(code) && Number.isFinite(n) && n > 0) clean[code] = n;
    else ignored++;
  }
  let out = clean;
  if (base !== 'USD') {
    const usd = clean.USD;
    if (!usd) return { ok: false, error: 'Base is ' + base + '. Include a USD rate or use USD as the base.' };
    out = {};
    for (const [c, r] of Object.entries(clean)) out[c] = r / usd;
    if (!(base in out)) out[base] = 1 / usd;
  }
  out.USD = 1;
  const count = Object.keys(out).length - 1;
  if (count < 1) return { ok: false, error: 'No valid currency codes were found.' };
  return { ok: true, rates: out, count, ignored };
}

export async function fetchOnlineRates() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'You are offline.' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    const parsed = parseRatesJSON(JSON.stringify({ base: 'USD', rates: json.rates || {} }));
    if (!parsed.ok) return parsed;
    const serverTime = json.time_last_update_unix ? json.time_last_update_unix * 1000 : Date.now();
    return { ...parsed, serverTime: Math.min(serverTime, Date.now()) };
  } catch (e) {
    return { ok: false, error: e && e.name === 'AbortError' ? 'The request timed out.' : 'Could not reach the rate service.' };
  } finally {
    clearTimeout(timer);
  }
}
