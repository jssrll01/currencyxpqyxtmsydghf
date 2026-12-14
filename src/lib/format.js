export const NUMBER_FORMATS = [
  { value: 'en', label: '1,234.56' },
  { value: 'de', label: '1.234,56' },
  { value: 'fr', label: '1 234,56' },
  { value: 'ch', label: '1\u2019234.56' },
  { value: 'in', label: '12,34,567.89' },
  { value: 'plain', label: '1234.56' }
];
const FORMATS = {
  en: { g: ',', d: '.' },
  de: { g: '.', d: ',' },
  fr: { g: '\u202F', d: ',' },
  ch: { g: '\u2019', d: '.' },
  in: { g: ',', d: '.', indian: true },
  plain: { g: '', d: '.' }
};

function group(intStr, f) {
  if (!f.g) return intStr;
  if (f.indian) {
    if (intStr.length <= 3) return intStr;
    const last = intStr.slice(-3);
    const rest = intStr.slice(0, -3);
    return rest.replace(/\B(?=(\d{2})+(?!\d))/g, f.g) + f.g + last;
  }
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, f.g);
}

export function formatNumber(value, { decimals = 2, format = 'en', smart = true, trim = false } = {}) {
  let n = Number(value);
  if (!Number.isFinite(n)) return '\u2014';
  const neg = n < 0;
  n = Math.abs(n);
  let d = Math.min(8, Math.max(0, Math.round(decimals)));
  if (smart && n > 0 && n < 1) {
    const leadingZeros = -Math.floor(Math.log10(n)) - 1;
    d = Math.min(8, Math.max(d, leadingZeros + 2));
  }
  if (n >= 1e15) return (neg ? '-' : '') + n.toExponential(3);
  const [i, fRaw = ''] = n.toFixed(d).split('.');
  const f = trim ? fRaw.replace(/0+$/, '') : fRaw;
  const F = FORMATS[format] || FORMATS.en;
  return (neg ? '-' : '') + group(i, F) + (f ? F.d + f : '');
}

export function sanitizeAmount(s) {
  let v = String(s).replace(/,/g, '.').replace(/[^\d.]/g, '');
  const i = v.indexOf('.');
  if (i !== -1) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/\./g, '');
  if (v.length > 15) v = v.slice(0, 15);
  if (/^0\d/.test(v)) v = v.replace(/^0+/, '') || '0';
  return v;
}
export function parseAmount(s) {
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

export function timeAgo(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' h ago';
  const d = Math.floor(h / 24);
  if (d < 30) return d + ' d ago';
  const mo = Math.floor(d / 30);
  if (mo < 12) return mo + ' mo ago';
  return Math.floor(d / 365) + ' y ago';
}
export function formatDateTime(ts) {
  try {
    return new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}
export function formatTime(ts) {
  try { return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}
export function dateGroup(ts) {
  const d = new Date(ts);
  const now = new Date();
  const sod = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((sod(now) - sod(d)) / 864e5);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return 'This week';
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}
export function formatBytes(b) {
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1048576).toFixed(2) + ' MB';
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function toCSV(rows) {
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}
export function parseCSV(text) {
  const s = String(text).replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') {
        if (s[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.length > 1 || row[0] !== '') rows.push(row);
  return rows;
}

export function downloadFile(name, text, type = 'application/json') {
  try {
    const blob = new Blob([text], { type: type + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (e) { return false; }
}
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
export async function shareText(title, text) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}
