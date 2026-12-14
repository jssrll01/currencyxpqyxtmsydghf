import { useSyncExternalStore } from 'react';
import { readKey, writeKey } from './storage.js';

const subs = new Set();
let state = { canInstall: false, installed: false, ios: false, updateReady: false };
let deferred = null;
let waiting = null;
let refreshing = false;
let started = false;

function set(patch) {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
}
function standalone() {
  try {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  } catch (e) { return false; }
}
function ios() {
  try {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  } catch (e) { return false; }
}

export function initPwa() {
  if (started || typeof window === 'undefined') return;
  started = true;
  set({ installed: standalone(), ios: ios() });
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    set({ canInstall: false, installed: true });
  });
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) window.location.reload();
  });
  const register = () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) { waiting = reg.waiting; set({ updateReady: true }); }
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) { waiting = w; set({ updateReady: true }); }
        });
      });
      const check = () => { reg.update().catch(() => {}); };
      setInterval(check, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    }).catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

export async function promptInstall() {
  if (!deferred) return 'unavailable';
  try {
    deferred.prompt();
    const r = await deferred.userChoice;
    deferred = null;
    set({ canInstall: false });
    return r && r.outcome ? r.outcome : 'dismissed';
  } catch (e) {
    return 'error';
  }
}
export function applyUpdate() {
  if (waiting) {
    refreshing = true;
    try { waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { window.location.reload(); }
  } else {
    window.location.reload();
  }
}
export function isInstallDismissed() {
  const d = readKey('pwa', { dismissedAt: 0 });
  const t = d ? Number(d.dismissedAt) : 0;
  return Number.isFinite(t) && Date.now() - t < 7 * 864e5;
}
export function dismissInstall() {
  writeKey('pwa', { dismissedAt: Date.now() });
}

const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
const snapshot = () => state;
export function usePwa() {
  const s = useSyncExternalStore(subscribe, snapshot, snapshot);
  return { ...s, promptInstall, applyUpdate };
}
