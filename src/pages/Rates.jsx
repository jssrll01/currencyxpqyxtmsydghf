import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, ClipboardPaste, Clock3, RefreshCw, RotateCcw, Search, Upload, X } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import OnlineBadge from '../components/OnlineBadge.jsx';
import CurrencyFlag from '../components/CurrencyFlag.jsx';
import CurrencySheet from '../components/CurrencySheet.jsx';
import Dropdown from '../components/Dropdown.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FilePicker from '../components/FilePicker.jsx';
import Button from '../components/Button.jsx';
import { Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { useConfirm } from '../components/Confirm.jsx';
import { useApp } from '../store/AppContext.jsx';
import { CURRENCIES, REGIONS } from '../data/currencies.js';
import { searchCurrencies } from '../lib/search.js';
import { parseRatesJSON } from '../lib/rates.js';
import { staleness } from '../lib/convert.js';
import { formatDateTime, timeAgo } from '../lib/format.js';
import { useDebounced, stagger } from '../hooks/hooks.js';

const SOURCES = { bundled: 'Bundled dataset', manual: 'Edited manually', online: 'Online update', import: 'Imported JSON' };
const SORTS = [
  { value: 'code', label: 'Sort: Code' },
  { value: 'name', label: 'Sort: Name' },
  { value: 'high', label: 'Sort: Rate high to low' },
  { value: 'low', label: 'Sort: Rate low to high' },
  { value: 'edited', label: 'Sort: Recently edited' }
];
const SAMPLE = '{"base":"USD","rates":{"EUR":0.92,"GBP":0.78}}';

export default function Rates() {
  return (
    <Boot kind="list">
      <RatesView />
    </Boot>
  );
}

function RatesView() {
  const { settings, updateSettings, rates, rateOf, fmt, refreshOnline, resetRates, applyRates, online } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const base = settings.ratesBase;
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 150);
  const [region, setRegion] = useState('All');
  const [sort, setSort] = useState('code');
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [imp, setImp] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const st = staleness(rates.updatedAt);

  const list = useMemo(() => {
    let items = CURRENCIES.filter((c) => c.code !== base && (region === 'All' || c.region === region));
    const s = dq.trim();
    if (s) return searchCurrencies(items, s);
    const r = (c) => rateOf(base, c.code);
    const edited = (c) => rates.updated[c.code] || 0;
    items = [...items];
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'high') items.sort((a, b) => r(b) - r(a));
    else if (sort === 'low') items.sort((a, b) => r(a) - r(b));
    else if (sort === 'edited') items.sort((a, b) => edited(b) - edited(a) || a.code.localeCompare(b.code));
    else items.sort((a, b) => a.code.localeCompare(b.code));
    return items;
  }, [base, region, dq, sort, rateOf, rates.updated]);

  const rateText = (v, code) => fmt(v, code, { decimals: v >= 1000 ? 2 : v >= 10 ? 3 : 4 });

  const refresh = async () => {
    if (!online) { toast('You are offline. Using stored rates.', { type: 'info' }); return; }
    setBusy(true);
    const res = await refreshOnline();
    setBusy(false);
    if (res.ok) toast(`Updated ${res.count} rates`, { type: 'success' });
    else toast(res.error || 'Could not refresh rates', { type: 'error' });
  };
  const reset = async () => {
    const go = await confirm({ title: 'Reset all rates?', message: 'Every rate returns to the bundled dataset and your manual edits are removed.', confirmLabel: 'Reset rates', danger: true });
    if (!go) return;
    resetRates();
    toast('Rates reset to defaults', { type: 'success' });
  };
  const closeImport = () => { setImp(false); setErr(''); };
  const doImport = () => {
    const res = parseRatesJSON(text);
    if (!res.ok) { setErr(res.error); return; }
    const n = applyRates(res.rates, 'import');
    closeImport();
    setText('');
    toast(`Imported ${n} rates${res.ignored ? ` (${res.ignored} ignored)` : ''}`, { type: 'success' });
  };
  const onFile = (t, file, error) => {
    if (!t) { setErr(error === 'too_large' ? 'That file is larger than 5 MB.' : 'That file could not be read.'); return; }
    setText(t);
    setErr('');
  };

  return (
    <>
      <PageHeader title="Rates" subtitle={`${CURRENCIES.length} currencies stored on this device`} right={<OnlineBadge />} />
      <div className="stack stagger" style={{ '--gap': 'var(--sp-4)' }}>
        <section className="card stack" style={stagger(0)} aria-label="Rate data status">
          <div className="cluster between" style={{ flexWrap: 'nowrap' }}>
            <div className="stack" style={{ '--gap': '2px' }}>
              <span className="eyebrow">Last updated</span>
              <span className="row-title">{formatDateTime(rates.updatedAt)}</span>
              <span className="row-sub">{timeAgo(rates.updatedAt)} {'\u00B7'} {SOURCES[rates.source] || 'Local'}</span>
            </div>
            <span className={`badge badge-${st.level === 'fresh' ? 'ok' : st.level === 'aging' ? 'warn' : 'danger'}`}>
              <Clock3 size={14} aria-hidden="true" />
              {st.label}
            </span>
          </div>
          {st.level !== 'fresh' ? <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>These rates are about {Math.floor(st.days)} days old. Refresh online or import newer rates for better accuracy.</p> : null}
          <div className="cluster">
            <Button variant="primary" icon={RefreshCw} loading={busy} disabled={!online} onClick={refresh}>Refresh online</Button>
            <Button icon={ClipboardPaste} onClick={() => setImp(true)}>Import JSON</Button>
            <Button variant="ghost" icon={RotateCcw} onClick={reset}>Reset</Button>
          </div>
          {!online ? <p className="faint" style={{ fontSize: 'var(--fs-xs)' }}>Offline mode: online refresh is disabled until you reconnect.</p> : null}
        </section>

        <div className="cluster between" style={{ ...stagger(1), flexWrap: 'nowrap' }}>
          <span className="label">Base currency</span>
          <button type="button" className="cur-pick" onClick={() => setSheet(true)} aria-label={`Base currency ${base}. Change`}>
            <CurrencyFlag code={base} size={32} />
            <span>{base}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="stack" style={{ ...stagger(2), '--gap': 'var(--sp-3)' }}>
          <div className="search">
            <Search size={18} aria-hidden="true" />
            <input className="input" type="text" inputMode="search" autoComplete="off" spellCheck={false} placeholder="Search currencies" aria-label="Search rates" value={q} onChange={(e) => setQ(e.target.value)} />
            {q ? <button type="button" className="btn btn-ghost btn-icon search-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={18} aria-hidden="true" /></button> : null}
          </div>
          <div className="chip-row" role="group" aria-label="Filter by region">
            {['All', ...REGIONS].map((r) => (
              <button key={r} type="button" className={'chip' + (region === r ? ' active' : '')} aria-pressed={region === r} onClick={() => setRegion(r)}>{r}</button>
            ))}
          </div>
          <Dropdown label="Sort rates" value={sort} options={SORTS} onChange={setSort} />
        </div>

        <div style={stagger(3)}>
          {list.length === 0 ? (
            <EmptyState icon={Search} title="No currencies found" text="Try another search or choose a different region." />
          ) : (
            <div className="list">
              {list.map((c) => (
                <button key={c.code} type="button" className="row tappable" onClick={() => navigate(`/rates/${base}/${c.code}`)} aria-label={`${c.name}. Open rate details`}>
                  <CurrencyFlag code={c.code} />
                  <span className="grow stack" style={{ '--gap': '2px' }}>
                    <span className="row-title">{c.code}</span>
                    <span className="row-sub truncate">{c.name}</span>
                  </span>
                  {rates.updated[c.code] ? <span className="dot-edited" title="Edited or updated" aria-label="Edited or updated" /> : null}
                  <span className="rate-val">{rateText(rateOf(base, c.code), c.code)}</span>
                  <ChevronRight size={16} color="var(--text-3)" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <CurrencySheet open={sheet} onClose={() => setSheet(false)} onSelect={(code) => updateSettings({ ratesBase: code })} selected={base} title="Base currency" />

      <Modal
        open={imp}
        onClose={closeImport}
        title="Import rates"
        footer={
          <div className="cluster confirm-actions">
            <Button variant="ghost" onClick={closeImport}>Cancel</Button>
            <Button variant="primary" onClick={doImport}>Import</Button>
          </div>
        }
      >
        <div className="stack">
          <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>Paste JSON like {SAMPLE}. Any base currency works as long as a USD rate is included.</p>
          <textarea className={'input' + (err ? ' invalid' : '')} spellCheck={false} aria-label="Rates JSON" placeholder={SAMPLE} value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} />
          {err ? <p className="field-error" role="alert">{err}</p> : null}
          <FilePicker accept=".json,application/json,text/plain" icon={Upload} onFile={onFile}>Choose a JSON file</FilePicker>
        </div>
      </Modal>
    </>
  );
}
