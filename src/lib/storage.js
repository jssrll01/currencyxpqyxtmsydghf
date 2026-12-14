const PREFIX = 'sys4:';
export const SCHEMA_VERSION = 1;
export const QUOTA_BYTES = 5 * 1024 * 1024;
const memory = new Map();
let backend;

function ls() {
  if (backend !== undefined) return backend;
  try {
    const t = '__sys4_probe__';
    window.localStorage.setItem(t, '1');
    window.localStorage.removeItem(t);
    backend = window.localStorage;
  } catch (e) {
    backend = null;
  }
  return backend;
}
export function isPersistent() { return !!ls(); }

function getRaw(k) {
  const s = ls();
  if (s) return s.getItem(PREFIX + k);
  return memory.has(PREFIX + k) ? memory.get(PREFIX + k) : null;
}
function setRaw(k, v) {
  const s = ls();
  if (s) s.setItem(PREFIX + k, v);
  else memory.set(PREFIX + k, v);
}

export function readKey(key, fallback, validate) {
  try {
    const raw = getRaw(key);
    if (raw == null) return fallback;
    const env = JSON.parse(raw);
    if (!env || typeof env !== 'object' || env.v !== SCHEMA_VERSION || !('data' in env)) return fallback;
    if (validate && !validate(env.data)) return fallback;
    return env.data;
  } catch (e) {
    return fallback;
  }
}

export function writeKey(key, data) {
  try {
    setRaw(key, JSON.stringify({ v: SCHEMA_VERSION, t: Date.now(), data }));
    return true;
  } catch (e) {
    return false;
  }
}

export function removeKey(key) {
  try {
    const s = ls();
    if (s) s.removeItem(PREFIX + key);
    else memory.delete(PREFIX + key);
  } catch (e) { /* ignore */ }
}

export function listKeys() {
  const out = [];
  try {
    const s = ls();
    if (s) {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k && k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
      }
    } else {
      memory.forEach((_, k) => out.push(k.slice(PREFIX.length)));
    }
  } catch (e) { /* ignore */ }
  return out;
}

export function usage() {
  let used = 0;
  const items = [];
  for (const k of listKeys()) {
    let raw = '';
    try { raw = getRaw(k) || ''; } catch (e) { /* ignore */ }
    const bytes = (PREFIX.length + k.length + raw.length) * 2;
    used += bytes;
    items.push({ key: k, bytes });
  }
  items.sort((a, b) => b.bytes - a.bytes);
  return { used, quota: QUOTA_BYTES, items, persistent: isPersistent() };
}

export function clearAll() {
  for (const k of listKeys()) removeKey(k);
}
