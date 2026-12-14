import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { readKey, writeKey, clearAll, SCHEMA_VERSION } from '../lib/storage.js';
import { CODES, getCurrency } from '../data/currencies.js';
import { convert as convertRaw, rateBetween } from '../lib/convert.js';
import { fetchOnlineRates } from '../lib/rates.js';
import { formatNumber } from '../lib/format.js';
import { setHaptics } from '../lib/haptics.js';
import { useToast } from '../components/Toast.jsx';
import {
  sanitizeSettings, sanitizeRates, sanitizeSnapshots, sanitizeFavorites,
  sanitizeHistory, sanitizeRecents, sanitizeConv, newId
} from './defaults.js';

const Ctx = createContext(null);

function mq(q) {
  try { return window.matchMedia(q); } catch (e) { return null; }
}
function useMedia(q, initial) {
  const [m, setM] = useState(() => { const l = mq(q); return l ? l.matches : initial; });
  useEffect(() => {
    const l = mq(q);
    if (!l) return undefined;
    const h = () => setM(l.matches);
    h();
    if (l.addEventListener) { l.addEventListener('change', h); return () => l.removeEventListener('change', h); }
    l.addListener(h);
    return () => l.removeListener(h);
  }, [q]);
  return m;
}
function usePersist(key, data, onFail) {
  const failRef = useRef(onFail);
  failRef.current = onFail;
  useEffect(() => { if (!writeKey(key, data)) failRef.current(); }, [key, data]);
}

export function AppProvider({ children }) {
  const toast = useToast();
  const [settings, setSettings] = useState(() => sanitizeSettings(readKey('settings', null)));
  const [rates, setRates] = useState(() => sanitizeRates(readKey('rates', null)));
  const [snapshots, setSnapshots] = useState(() => sanitizeSnapshots(readKey('snapshots', [])));
  const [favorites, setFavorites] = useState(() => sanitizeFavorites(readKey('favorites', null)));
  const [history, setHistory] = useState(() => sanitizeHistory(readKey('history', [])));
  const [recents, setRecents] = useState(() => sanitizeRecents(readKey('recents', [])));
  const [conv, setConv] = useState(() => sanitizeConv(readKey('convert', null), sanitizeSettings(readKey('settings', null))));
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const systemDark = useMedia('(prefers-color-scheme: dark)', true);
  const reduceOS = useMedia('(prefers-reduced-motion: reduce)', false);
  const ratesRef = useRef(rates);
  ratesRef.current = rates;

  const warned = useRef(false);
  const fail = useCallback(() => {
    if (!warned.current) {
      warned.current = true;
      toast('Storage is unavailable or full. Changes may not be saved.', { type: 'error', duration: 5000 });
    }
  }, [toast]);
  usePersist('settings', settings, fail);
  usePersist('rates', rates, fail);
  usePersist('snapshots', snapshots, fail);
  usePersist('favorites', favorites, fail);
  usePersist('history', history, fail);
  usePersist('recents', recents, fail);
  usePersist('convert', conv, fail);

  const resolvedTheme = settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;
  const motion = settings.animation === 'full' && reduceOS ? 'reduced' : settings.animation;

  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = resolvedTheme;
    el.dataset.accent = ['soft', 'balanced', 'vivid'][settings.accentIntensity - 1] || 'balanced';
    el.dataset.density = settings.density;
    el.dataset.radius = settings.rounding;
    el.dataset.motion = motion;
    el.style.fontSize = settings.fontSize + '%';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolvedTheme === 'dark' ? '#0b0f14' : '#f3f5f8');
    setHaptics(settings.haptics);
  }, [resolvedTheme, motion, settings.accentIntensity, settings.density, settings.rounding, settings.fontSize, settings.haptics]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // Settings
  const updateSettings = useCallback((patch) => {
    setSettings((s) => sanitizeSettings({ ...s, ...patch, home: { ...s.home, ...((patch && patch.home) || {}) } }));
  }, []);
  const resetSettings = useCallback(() => {
    setSettings((s) => ({ ...sanitizeSettings(null), onboarded: s.onboarded }));
  }, []);

  // Rates
  const commitRates = useCallback((next) => {
    ratesRef.current = next;
    setRates(next);
    setSnapshots((s) => [...s, { t: next.updatedAt, v: next.values }].slice(-20));
  }, []);
  const setRate = useCallback((code, value) => {
    const n = Number(value);
    if (!CODES.has(code) || code === 'USD' || !Number.isFinite(n) || n <= 0) return false;
    const now = Date.now();
    const r = ratesRef.current;
    commitRates({ ...r, values: { ...r.values, [code]: n }, updated: { ...r.updated, [code]: now }, updatedAt: now, source: 'manual' });
    return true;
  }, [commitRates]);
  // Sets "1 base = x code". Rates are stored per 1 USD internally.
  const setCrossRate = useCallback((base, code, x) => {
    const n = Number(x);
    const b = ratesRef.current.values[base];
    if (!(b > 0) || !(n > 0) || base === code) return false;
    if (code === 'USD') return setRate(base, 1 / n);
    return setRate(code, n * b);
  }, [setRate]);
  const applyRates = useCallback((map, source, time) => {
    const t = time || Date.now();
    const r = ratesRef.current;
    const values = { ...r.values };
    const updated = { ...r.updated };
    let n = 0;
    for (const [k, v] of Object.entries(map || {})) {
      if (CODES.has(k) && k !== 'USD' && Number.isFinite(v) && v > 0) { values[k] = v; updated[k] = t; n++; }
    }
    commitRates({ values, updated, updatedAt: t, source });
    return n;
  }, [commitRates]);
  const resetRates = useCallback(() => {
    const d = sanitizeRates(null);
    ratesRef.current = d;
    setRates(d);
    setSnapshots([]);
  }, []);
  const refreshOnline = useCallback(async () => {
    const res = await fetchOnlineRates();
    if (!res.ok) return res;
    const count = applyRates(res.rates, 'online', res.serverTime);
    return { ok: true, count };
  }, [applyRates]);

  // Favorites and recents
  const toggleFavorite = useCallback((code) => {
    if (!CODES.has(code)) return;
    setFavorites((f) => (f.some((x) => x.code === code) ? f.filter((x) => x.code !== code) : [...f, { code, pinned: false }]));
  }, []);
  const togglePin = useCallback((code) => {
    setFavorites((f) => f.map((x) => (x.code === code ? { ...x, pinned: !x.pinned } : x)));
  }, []);
  const reorderFavorites = useCallback((codes) => {
    setFavorites((f) => {
      const map = new Map(f.map((x) => [x.code, x]));
      const next = codes.map((c) => map.get(c)).filter(Boolean);
      f.forEach((x) => { if (!codes.includes(x.code)) next.push(x); });
      return next;
    });
  }, []);
  const pushRecent = useCallback((code) => {
    if (!CODES.has(code)) return;
    setRecents((r) => [code, ...r.filter((c) => c !== code)].slice(0, 8));
  }, []);

  // History
  const addHistory = useCallback((e) => {
    if (!e || !CODES.has(e.from) || !CODES.has(e.to) || !Number.isFinite(e.result)) return null;
    const entry = { id: newId(), ts: Date.now(), from: e.from, to: e.to, amount: e.amount, result: e.result, rate: e.rate, starred: false };
    setHistory((h) => {
      const top = h[0];
      if (top && top.from === entry.from && top.to === entry.to && top.amount === entry.amount && entry.ts - top.ts < 300000) return h;
      return [entry, ...h].slice(0, 500);
    });
    return entry;
  }, []);
  const toggleStar = useCallback((id) => setHistory((h) => h.map((x) => (x.id === id ? { ...x, starred: !x.starred } : x))), []);
  const deleteHistory = useCallback((id) => setHistory((h) => h.filter((x) => x.id !== id)), []);
  const clearHistory = useCallback(() => setHistory([]), []);
  const importHistory = useCallback((items, mode = 'merge') => {
    const clean = sanitizeHistory(items);
    setHistory((h) => {
      if (mode === 'replace') return clean;
      const ids = new Set(h.map((x) => x.id));
      return sanitizeHistory([...h, ...clean.filter((x) => !ids.has(x.id))]);
    });
    return clean.length;
  }, []);

  // Converter state
  const setConvert = useCallback((patch) => setConv((c) => sanitizeConv({ ...c, ...patch }, sanitizeSettings(null))), []);

  // Formatting and math
  const fmt = useCallback((value, code, opts = {}) => {
    const dec = settings.minorUnits && code ? getCurrency(code).decimals : settings.decimals;
    return formatNumber(value, { decimals: dec, format: settings.numberFormat, smart: settings.smartDecimals, ...opts });
  }, [settings.minorUnits, settings.decimals, settings.numberFormat, settings.smartDecimals]);
  const convertValue = useCallback((amount, from, to) => convertRaw(amount, from, to, rates.values), [rates.values]);
  const rateOf = useCallback((from, to) => rateBetween(from, to, rates.values), [rates.values]);

  // Data management
  const exportBackup = useCallback(() => ({
    app: 'sys4', schema: SCHEMA_VERSION, exportedAt: new Date().toISOString(),
    data: { settings, rates, snapshots, favorites, history, recents, convert: conv }
  }), [settings, rates, snapshots, favorites, history, recents, conv]);
  const importBackup = useCallback((obj) => {
    try {
      if (!obj || obj.app !== 'sys4' || !obj.data || typeof obj.data !== 'object') return { ok: false, error: 'This file is not a \u20ACurrency backup.' };
      const d = obj.data;
      const s = sanitizeSettings(d.settings);
      setSettings(s);
      setRates(sanitizeRates(d.rates));
      setSnapshots(sanitizeSnapshots(d.snapshots));
      setFavorites(sanitizeFavorites(d.favorites));
      setHistory(sanitizeHistory(d.history));
      setRecents(sanitizeRecents(d.recents));
      setConv(sanitizeConv(d.convert, s));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'The backup could not be read.' };
    }
  }, []);
  const clearCache = useCallback(async () => {
    setSnapshots([]);
    setRecents([]);
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.filter((n) => n.includes('runtime')).map((n) => caches.delete(n)));
      }
    } catch (e) { /* ignore */ }
    return true;
  }, []);
  const resetApp = useCallback(() => {
    clearAll();
    const s = sanitizeSettings(null);
    setSettings(s);
    setRates(sanitizeRates(null));
    setSnapshots([]);
    setFavorites(sanitizeFavorites(null));
    setHistory([]);
    setRecents([]);
    setConv(sanitizeConv(null, s));
  }, []);

  const value = {
    settings, updateSettings, resetSettings,
    rates, snapshots, setRate, setCrossRate, applyRates, resetRates, refreshOnline,
    favorites, toggleFavorite, togglePin, reorderFavorites, recents, pushRecent,
    history, addHistory, toggleStar, deleteHistory, clearHistory, importHistory,
    conv, setConvert,
    fmt, convertValue, rateOf,
    exportBackup, importBackup, clearCache, resetApp,
    online, resolvedTheme, motion
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
