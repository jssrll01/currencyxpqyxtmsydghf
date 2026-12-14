import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Copy, Download, FileDown, History as HistoryIcon, Play, Search, Star, Trash2, Upload, X } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import CurrencyFlag from '../components/CurrencyFlag.jsx';
import Dropdown from '../components/Dropdown.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FilePicker from '../components/FilePicker.jsx';
import Button, { IconButton } from '../components/Button.jsx';
import { Sheet } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { useConfirm } from '../components/Confirm.jsx';
import { useApp } from '../store/AppContext.jsx';
import { getCurrency } from '../data/currencies.js';
import { copyText, dateGroup, downloadFile, formatTime, parseCSV, toCSV } from '../lib/format.js';
import { trimNum } from '../lib/num.js';
import { useDebounced, stagger } from '../hooks/hooks.js';

const stamp = () => new Date().toISOString().slice(0, 10);

function csvToItems(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (n) => head.indexOf(n);
  const iFrom = col('from');
  const iTo = col('to');
  const iAmt = col('amount');
  const iRes = col('result');
  if (iFrom < 0 || iTo < 0 || iAmt < 0 || iRes < 0) return [];
  const iId = col('id');
  const iTs = col('timestamp') >= 0 ? col('timestamp') : col('date');
  const iRate = col('rate');
  const iStar = col('starred');
  return rows.slice(1).map((r) => {
    const raw = iTs >= 0 ? String(r[iTs] || '').trim() : '';
    let ts = Number(raw);
    if (!raw || !Number.isFinite(ts)) ts = Date.parse(raw);
    if (!Number.isFinite(ts)) ts = Date.now();
    return {
      id: iId >= 0 ? String(r[iId] || '').trim() : '',
      ts,
      from: String(r[iFrom] || '').trim().toUpperCase(),
      to: String(r[iTo] || '').trim().toUpperCase(),
      amount: Number(r[iAmt]),
      result: Number(r[iRes]),
      rate: iRate >= 0 ? Number(r[iRate]) : NaN,
      starred: iStar >= 0 && /^(true|1|yes)$/i.test(String(r[iStar] || '').trim())
    };
  });
}

export default function HistoryPage() {
  return (
    <Boot kind="list">
      <HistoryView />
    </Boot>
  );
}

function HistoryView() {
  const { history, toggleStar, deleteHistory, clearHistory, importHistory, setConvert, fmt } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 200);
  const [filter, setFilter] = useState('all');
  const [cur, setCur] = useState('ALL');
  const [active, setActive] = useState(null);
  const [tools, setTools] = useState(false);
  const lastActive = useRef(null);
  if (active) lastActive.current = active;
  const a = active || lastActive.current;

  const curOptions = useMemo(() => {
    const set = new Set();
    history.forEach((h) => { set.add(h.from); set.add(h.to); });
    return [{ value: 'ALL', label: 'All currencies' }, ...[...set].sort().map((c) => ({ value: c, label: c }))];
  }, [history]);
  const curValue = curOptions.some((o) => o.value === cur) ? cur : 'ALL';

  const groups = useMemo(() => {
    const s = dq.trim().toLowerCase();
    const list = history.filter((h) => {
      if (filter === 'starred' && !h.starred) return false;
      if (curValue !== 'ALL' && h.from !== curValue && h.to !== curValue) return false;
      if (!s) return true;
      return h.from.toLowerCase().includes(s) || h.to.toLowerCase().includes(s) || getCurrency(h.from).name.toLowerCase().includes(s) || getCurrency(h.to).name.toLowerCase().includes(s) || String(h.amount).includes(s);
    });
    const out = [];
    list.forEach((h) => {
      const label = dateGroup(h.ts);
      const g = out[out.length - 1];
      if (g && g.label === label) g.items.push(h);
      else out.push({ label, items: [h] });
    });
    return out;
  }, [history, dq, filter, curValue]);

  const rerun = () => {
    const h = a;
    setActive(null);
    if (!h) return;
    setConvert({ amount: trimNum(h.amount, 8), from: h.from, to: h.to });
    navigate('/');
  };
  const copy = async () => {
    if (!a) return;
    const ok = await copyText(`${fmt(a.amount, a.from)} ${a.from} = ${fmt(a.result, a.to)} ${a.to}`);
    setActive(null);
    toast(ok ? 'Copied' : 'Could not copy', { type: ok ? 'success' : 'error' });
  };
  const star = () => { if (a) toggleStar(a.id); setActive(null); };
  const remove = () => {
    const h = a;
    setActive(null);
    if (!h) return;
    deleteHistory(h.id);
    toast('Entry deleted', { type: 'info', action: { label: 'Undo', onClick: () => importHistory([h], 'merge') } });
  };
  const clearAll = async () => {
    const go = await confirm({ title: 'Clear all history?', message: `This removes all ${history.length} conversions, including starred ones.`, confirmLabel: 'Clear all', danger: true });
    if (!go) return;
    const prev = history;
    clearHistory();
    toast('History cleared', { type: 'info', action: { label: 'Undo', onClick: () => importHistory(prev, 'replace') } });
  };

  const exportJSON = () => {
    const ok = downloadFile(`currency-history-${stamp()}.json`, JSON.stringify({ app: 'sys4', type: 'history', exportedAt: new Date().toISOString(), items: history }, null, 2));
    setTools(false);
    toast(ok ? 'JSON exported' : 'Export failed', { type: ok ? 'success' : 'error' });
  };
  const exportCSV = () => {
    const rows = [['id', 'timestamp', 'date', 'from', 'to', 'amount', 'result', 'rate', 'starred'], ...history.map((h) => [h.id, h.ts, new Date(h.ts).toISOString(), h.from, h.to, h.amount, h.result, h.rate, h.starred ? 'true' : 'false'])];
    const ok = downloadFile(`currency-history-${stamp()}.csv`, toCSV(rows), 'text/csv');
    setTools(false);
    toast(ok ? 'CSV exported' : 'Export failed', { type: ok ? 'success' : 'error' });
  };
  const onFile = (text, file, error) => {
    if (!text) { toast(error === 'too_large' ? 'That file is larger than 5 MB' : 'That file could not be read', { type: 'error' }); return; }
    let items = null;
    const name = String((file && file.name) || '').toLowerCase();
    try {
      if (name.endsWith('.csv') || !/^\s*[[{]/.test(text)) items = csvToItems(text);
      else {
        const obj = JSON.parse(text);
        items = Array.isArray(obj) ? obj : Array.isArray(obj.items) ? obj.items : Array.isArray(obj.history) ? obj.history : obj.data && Array.isArray(obj.data.history) ? obj.data.history : null;
      }
    } catch (e) { items = null; }
    if (!items || !items.length) { toast('No history entries found in that file', { type: 'error' }); return; }
    const n = importHistory(items, 'merge');
    setTools(false);
    toast(n ? `Imported ${n} entries` : 'No valid entries found', { type: n ? 'success' : 'error' });
  };

  return (
    <>
      <PageHeader
        title="History"
        subtitle={`${history.length} saved ${history.length === 1 ? 'conversion' : 'conversions'}`}
        right={
          <>
            <IconButton icon={FileDown} label="Export or import history" variant="secondary" onClick={() => setTools(true)} />
            {history.length ? <IconButton icon={Trash2} label="Clear all history" variant="secondary" onClick={clearAll} /> : null}
          </>
        }
      />
      {history.length === 0 ? (
        <EmptyState icon={HistoryIcon} title="No history yet" text="Conversions are saved here automatically after you pause on a result. You can also import a backup." action={<Button variant="primary" onClick={() => navigate('/')}>Start converting</Button>} />
      ) : (
        <div className="stack stagger" style={{ '--gap': 'var(--sp-4)' }}>
          <div className="stack" style={{ ...stagger(0), '--gap': 'var(--sp-3)' }}>
            <div className="search">
              <Search size={18} aria-hidden="true" />
              <input className="input" type="text" inputMode="search" autoComplete="off" spellCheck={false} placeholder="Search by code, name or amount" aria-label="Search history" value={q} onChange={(e) => setQ(e.target.value)} />
              {q ? <button type="button" className="btn btn-ghost btn-icon search-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={18} aria-hidden="true" /></button> : null}
            </div>
            <div className="cluster">
              <button type="button" className={'chip' + (filter === 'all' ? ' active' : '')} onClick={() => setFilter('all')}>All</button>
              <button type="button" className={'chip' + (filter === 'starred' ? ' active' : '')} onClick={() => setFilter('starred')}><Star size={14} aria-hidden="true" />Starred</button>
              <Dropdown label="Filter by currency" value={curValue} options={curOptions} onChange={setCur} />
            </div>
          </div>
          {groups.length === 0 ? (
            <EmptyState icon={Search} title="No matching entries" text="Try clearing the search or filters." />
          ) : (
            groups.map((g, gi) => (
              <section key={g.label} style={stagger(gi + 1)} aria-label={g.label}>
                <p className="eyebrow" style={{ marginBottom: 'var(--sp-2)' }}>{g.label}</p>
                <div className="list">
                  {g.items.map((h) => (
                    <div className="row hist-row" key={h.id}>
                      <button type="button" className="hist-main" onClick={() => setActive(h)} aria-label={`${fmt(h.amount, h.from)} ${h.from} to ${fmt(h.result, h.to)} ${h.to}. Open actions`}>
                        <span className="flag-pair"><CurrencyFlag code={h.from} size={32} /><CurrencyFlag code={h.to} size={32} /></span>
                        <span className="grow stack" style={{ '--gap': '2px' }}>
                          <span className="hist-title truncate">{fmt(h.amount, h.from)} {h.from}<ArrowRight size={14} aria-hidden="true" />{fmt(h.result, h.to)} {h.to}</span>
                          <span className="row-sub truncate">{formatTime(h.ts)} {'\u00B7'} 1 {h.from} = {fmt(h.rate, h.to, { decimals: 4 })} {h.to}</span>
                        </span>
                      </button>
                      <button type="button" className="btn btn-ghost btn-icon" aria-label={h.starred ? 'Remove star' : 'Star entry'} aria-pressed={h.starred} onClick={() => toggleStar(h.id)}>
                        <Star size={20} fill={h.starred ? 'currentColor' : 'none'} color={h.starred ? 'var(--warn)' : 'currentColor'} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      <Sheet open={!!active} onClose={() => setActive(null)} title={a ? `${fmt(a.amount, a.from)} ${a.from} to ${a.to}` : ''}>
        <div className="list">
          <button type="button" className="row tappable" onClick={rerun}><Play size={20} aria-hidden="true" /><span className="row-title">Re-run this conversion</span></button>
          <button type="button" className="row tappable" onClick={copy}><Copy size={20} aria-hidden="true" /><span className="row-title">Copy result</span></button>
          <button type="button" className="row tappable" onClick={star}><Star size={20} aria-hidden="true" /><span className="row-title">{a && a.starred ? 'Remove star' : 'Star entry'}</span></button>
          <button type="button" className="row tappable" onClick={remove} style={{ color: 'var(--danger)' }}><Trash2 size={20} aria-hidden="true" /><span className="row-title">Delete entry</span></button>
        </div>
      </Sheet>

      <Sheet open={tools} onClose={() => setTools(false)} title="Export and import">
        <div className="stack">
          <div className="list">
            <button type="button" className="row tappable" onClick={exportJSON} disabled={!history.length}><Download size={20} aria-hidden="true" /><span className="row-title">Export as JSON</span></button>
            <button type="button" className="row tappable" onClick={exportCSV} disabled={!history.length}><Download size={20} aria-hidden="true" /><span className="row-title">Export as CSV</span></button>
          </div>
          <FilePicker accept=".json,.csv,application/json,text/csv,text/plain" icon={Upload} block onFile={onFile}>Import JSON or CSV</FilePicker>
          <p className="faint" style={{ fontSize: 'var(--fs-xs)' }}>Imports are merged with your current history. Duplicates are skipped.</p>
        </div>
      </Sheet>
    </>
  );
}
