import { CODES, DEFAULT_RATES, BUNDLED_AT } from '../data/currencies.js';

export const DEFAULT_SETTINGS = {
  theme: 'system',
  accentIntensity: 2,
  fontSize: 100,
  density: 'comfortable',
  rounding: 'soft',
  numberFormat: 'en',
  decimals: 2,
  smartDecimals: true,
  minorUnits: false,
  baseCurrency: 'USD',
  targetCurrency: 'EUR',
  ratesBase: 'USD',
  haptics: true,
  animation: 'full',
  autoSaveHistory: true,
  sortCurrencies: 'code',
  groupByRegion: false,
  onboarded: false,
  home: { chips: true, keypad: true, multi: true, recents: true, details: true }
};
export const DEFAULT_FAVORITES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];

const ENUMS = {
  theme: ['system', 'light', 'dark'],
  density: ['compact', 'comfortable', 'spacious'],
  rounding: ['sharp', 'soft', 'round'],
  animation: ['full', 'reduced', 'off'],
  numberFormat: ['en', 'de', 'fr', 'ch', 'in', 'plain'],
  sortCurrencies: ['code', 'name', 'region']
};
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function sanitizeSettings(raw) {
  const out = { ...DEFAULT_SETTINGS, home: { ...DEFAULT_SETTINGS.home } };
  if (!isObj(raw)) return out;
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (k === 'home') {
      if (isObj(raw.home)) for (const h of Object.keys(DEFAULT_SETTINGS.home)) if (typeof raw.home[h] === 'boolean') out.home[h] = raw.home[h];
      continue;
    }
    if (typeof raw[k] !== typeof DEFAULT_SETTINGS[k]) continue;
    if (ENUMS[k] && !ENUMS[k].includes(raw[k])) continue;
    out[k] = raw[k];
  }
  out.fontSize = clamp(Math.round(Number(out.fontSize)) || 100, 85, 130);
  out.decimals = clamp(Math.round(Number(out.decimals)) || 0, 0, 8);
  out.accentIntensity = clamp(Math.round(Number(out.accentIntensity)) || 2, 1, 3);
  for (const k of ['baseCurrency', 'targetCurrency', 'ratesBase']) if (!CODES.has(out[k])) out[k] = DEFAULT_SETTINGS[k];
  return out;
}

export function sanitizeRates(raw) {
  const out = { values: { ...DEFAULT_RATES }, updated: {}, updatedAt: BUNDLED_AT, source: 'bundled' };
  if (!isObj(raw)) return out;
  if (isObj(raw.values)) for (const [k, v] of Object.entries(raw.values)) if (CODES.has(k) && Number.isFinite(v) && v > 0) out.values[k] = v;
  out.values.USD = 1;
  if (isObj(raw.updated)) for (const [k, v] of Object.entries(raw.updated)) if (CODES.has(k) && Number.isFinite(v)) out.updated[k] = v;
  if (Number.isFinite(raw.updatedAt)) out.updatedAt = raw.updatedAt;
  if (['bundled', 'manual', 'online', 'import'].includes(raw.source)) out.source = raw.source;
  return out;
}

export function sanitizeSnapshots(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((s) => isObj(s) && Number.isFinite(s.t) && isObj(s.v)).slice(-20);
}

export function sanitizeFavorites(raw) {
  if (!Array.isArray(raw)) return DEFAULT_FAVORITES.map((code) => ({ code, pinned: false }));
  const seen = new Set();
  const out = [];
  for (const f of raw) {
    const code = typeof f === 'string' ? f : f && f.code;
    if (!CODES.has(code) || seen.has(code)) continue;
    seen.add(code);
    out.push({ code, pinned: !!(f && f.pinned) });
  }
  return out;
}

export function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const h of raw) {
    if (!isObj(h) || !CODES.has(h.from) || !CODES.has(h.to)) continue;
    const amount = Number(h.amount);
    const result = Number(h.result);
    if (!Number.isFinite(amount) || !Number.isFinite(result)) continue;
    const id = typeof h.id === 'string' && h.id ? h.id : newId();
    if (seen.has(id)) continue;
    seen.add(id);
    const rate = Number(h.rate);
    out.push({
      id,
      ts: Number.isFinite(Number(h.ts)) ? Number(h.ts) : Date.now(),
      from: h.from,
      to: h.to,
      amount,
      result,
      rate: Number.isFinite(rate) ? rate : amount ? result / amount : 0,
      starred: h.starred === true || h.starred === 'true'
    });
  }
  out.sort((a, b) => b.ts - a.ts);
  return out.slice(0, 500);
}

export function sanitizeRecents(raw) {
  return Array.isArray(raw) ? [...new Set(raw.filter((c) => CODES.has(c)))].slice(0, 8) : [];
}

export function sanitizeConv(raw, settings) {
  const out = { amount: '100', from: settings.baseCurrency, to: settings.targetCurrency, targets: ['GBP', 'JPY', 'CAD'] };
  if (!isObj(raw)) return out;
  if (typeof raw.amount === 'string' && /^\d*\.?\d*$/.test(raw.amount) && raw.amount.length <= 15) out.amount = raw.amount;
  if (CODES.has(raw.from)) out.from = raw.from;
  if (CODES.has(raw.to)) out.to = raw.to;
  if (Array.isArray(raw.targets)) out.targets = [...new Set(raw.targets.filter((c) => CODES.has(c)))].slice(0, 8);
  return out;
}
