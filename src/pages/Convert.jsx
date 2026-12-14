import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Bookmark, Calculator, ChevronDown, Copy, Delete, Keyboard, Plus, Share2, SlidersHorizontal, Star, TrendingUp, X } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import OnlineBadge from '../components/OnlineBadge.jsx';
import CurrencyFlag from '../components/CurrencyFlag.jsx';
import CurrencySheet from '../components/CurrencySheet.jsx';
import AnimatedNumber from '../components/AnimatedNumber.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Slider from '../components/Slider.jsx';
import Button, { IconButton } from '../components/Button.jsx';
import { useToast } from '../components/Toast.jsx';
import { useApp } from '../store/AppContext.jsx';
import { getCurrency } from '../data/currencies.js';
import { NUMBER_FORMATS, copyText, formatDateTime, parseAmount, sanitizeAmount, shareText, timeAgo } from '../lib/format.js';
import { staleness } from '../lib/convert.js';
import { evalExpr, trimNum } from '../lib/num.js';
import { haptic } from '../lib/haptics.js';
import { stagger } from '../hooks/hooks.js';

const CHIPS = [1, 10, 50, 100, 500, 1000];
const OP_RE = /[+\u2212\u00d7\u00f7]/;
const OP_RE_G = /[+\u2212\u00d7\u00f7]/g;
const MINUS = '\u2212';
const TIMES = '\u00d7';
const DIVIDE = '\u00f7';
const KEYS = [
  { k: 'C', label: 'C', aria: 'Clear', cls: 'op' },
  { k: DIVIDE, label: DIVIDE, aria: 'Divide', cls: 'op' },
  { k: TIMES, label: TIMES, aria: 'Multiply', cls: 'op' },
  { k: 'back', icon: Delete, aria: 'Backspace', cls: 'op' },
  { k: '7', label: '7', aria: '7' },
  { k: '8', label: '8', aria: '8' },
  { k: '9', label: '9', aria: '9' },
  { k: MINUS, label: MINUS, aria: 'Minus', cls: 'op' },
  { k: '4', label: '4', aria: '4' },
  { k: '5', label: '5', aria: '5' },
  { k: '6', label: '6', aria: '6' },
  { k: '+', label: '+', aria: 'Plus', cls: 'op' },
  { k: '1', label: '1', aria: '1' },
  { k: '2', label: '2', aria: '2' },
  { k: '3', label: '3', aria: '3' },
  { k: '=', label: '=', aria: 'Equals', cls: 'eq' },
  { k: '0', label: '0', aria: '0', cls: 'wide' },
  { k: '.', label: '.', aria: 'Decimal point' }
];

function sizeFor(len) {
  if (len > 18) return '1.1rem';
  if (len > 14) return '1.35rem';
  if (len > 11) return '1.7rem';
  if (len > 8) return '2rem';
  return undefined;
}

export default function Convert() {
  return (
    <Boot kind="convert">
      <ConvertView />
    </Boot>
  );
}

function ConvertView() {
  const { settings, updateSettings, conv, setConvert, rates, fmt, convertValue, rateOf, addHistory, recents, favorites } = useApp();
  const toast = useToast();
  const home = settings.home;
  const { from, to } = conv;
  const amount = parseAmount(conv.amount);
  const result = convertValue(amount, from, to);
  const ok = Number.isFinite(result);
  const rate = rateOf(from, to);
  const inverse = rateOf(to, from);
  const st = staleness(rates.updatedAt);

  const [expr, setExpr] = useState(conv.amount);
  const [pad, setPad] = useState(false);
  const [showFmt, setShowFmt] = useState(false);
  const [editingTo, setEditingTo] = useState(false);
  const [toText, setToText] = useState('');
  const [sheet, setSheet] = useState(null);
  const [rot, setRot] = useState(0);
  const toRef = useRef(null);
  const padOn = pad && home.keypad;
  const excludeFrom = useMemo(() => [from], [from]);

  const rateFmt = (v, code) => fmt(v, code, { decimals: v >= 1000 ? 2 : v >= 10 ? 3 : 4 });
  const summary = ok ? `${fmt(amount, from)} ${from} = ${fmt(result, to)} ${to}` : '';
  const hasOp = OP_RE.test(expr);

  useEffect(() => {
    if (editingTo && toRef.current) toRef.current.focus();
  }, [editingTo]);

  // Auto-save to history after the user pauses (never on first mount).
  const histKey = `${conv.amount}|${from}|${to}`;
  const lastKey = useRef(histKey);
  useEffect(() => {
    if (lastKey.current === histKey) return undefined;
    lastKey.current = histKey;
    if (!settings.autoSaveHistory || !(amount > 0) || !Number.isFinite(result)) return undefined;
    const t = setTimeout(() => addHistory({ from, to, amount, result, rate }), 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [histKey]);

  const commit = (e) => {
    setExpr(e);
    let amt = e;
    if (OP_RE.test(e)) {
      const v = evalExpr(e);
      amt = Number.isFinite(v) ? trimNum(Math.min(Math.max(0, v), 1e12), 6) : conv.amount;
    }
    setConvert({ amount: amt });
  };

  const onAmountInput = (e) => {
    const v = sanitizeAmount(e.target.value);
    setEditingTo(false);
    commit(v);
  };

  const startEditTo = () => {
    setToText(ok ? trimNum(result, Math.max(2, settings.decimals)) : '');
    setEditingTo(true);
  };
  const onToInput = (e) => {
    const v = sanitizeAmount(e.target.value);
    setToText(v);
    const back = convertValue(parseAmount(v), to, from);
    const s = Number.isFinite(back) ? trimNum(back, 8) : '0';
    setExpr(s);
    setConvert({ amount: s });
  };

  const press = (k) => {
    haptic();
    setEditingTo(false);
    let e = expr;
    const last = e.slice(-1);
    const isOp = (c) => !!c && OP_RE.test(c);
    const cur = e.split(OP_RE).pop();
    if (k === 'C') e = '';
    else if (k === 'back') e = e.slice(0, -1);
    else if (k === '=') {
      const v = evalExpr(e);
      if (Number.isFinite(v)) e = trimNum(Math.max(0, v), 6);
    } else if (isOp(k)) {
      if (!e) return;
      e = isOp(last) ? e.slice(0, -1) + k : e + k;
    } else if (k === '.') {
      if (cur.includes('.')) return;
      e += cur === '' ? '0.' : '.';
    } else {
      e = cur === '0' ? e.slice(0, -1) + k : e + k;
    }
    if (!OP_RE.test(e) && e.length > 15) return;
    if (e.length > 40) return;
    commit(e);
  };

  const swap = () => {
    haptic();
    setRot((r) => r + 1);
    setEditingTo(false);
    setConvert({ from: to, to: from });
  };
  const copy = async () => {
    if (!summary) { toast('Enter an amount first', { type: 'info' }); return; }
    const done = await copyText(summary);
    haptic(done ? 'success' : 'warn');
    toast(done ? 'Result copied' : 'Could not copy', { type: done ? 'success' : 'error' });
  };
  const share = async () => {
    if (!summary) { toast('Enter an amount first', { type: 'info' }); return; }
    const r = await shareText('\u20ACurrency', `${summary}\nRate: 1 ${from} = ${rateFmt(rate, to)} ${to} (updated ${formatDateTime(rates.updatedAt)})`);
    if (r === 'copied') toast('Sharing is unavailable. Copied instead.', { type: 'info' });
    else if (r === 'failed') toast('Could not share', { type: 'error' });
  };
  const save = () => {
    if (!(amount > 0) || !ok) { toast('Enter an amount first', { type: 'info' }); return; }
    addHistory({ from, to, amount, result, rate });
    haptic('success');
    toast('Saved to history', { type: 'success' });
  };

  const live = useRef({});
  live.current = { swap, copy };
  useEffect(() => {
    const h = (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'KeyS') { e.preventDefault(); live.current.swap(); }
      else if (e.code === 'KeyC') { e.preventDefault(); live.current.copy(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const onPick = (which) => (code) => {
    if (which === 'from') setConvert(code === conv.to ? { from: code, to: conv.from } : { from: code });
    else setConvert(code === conv.from ? { to: code, from: conv.to } : { to: code });
  };
  const toggleTarget = (code) => {
    const t = conv.targets.includes(code) ? conv.targets.filter((c) => c !== code) : [...conv.targets, code].slice(0, 8);
    setConvert({ targets: t });
  };
  const useFavorites = () => {
    const t = favorites.map((f) => f.code).filter((c) => c !== from).slice(0, 8);
    setConvert({ targets: t });
    toast(t.length ? 'Comparing your favorites' : 'No favorites yet', { type: t.length ? 'success' : 'info' });
  };

  const targets = conv.targets.filter((c) => c !== from);
  const recentList = recents.filter((c) => c !== to && c !== from).slice(0, 6);
  const resultText = ok ? fmt(result, to) : '';

  return (
    <>
      <PageHeader title="Convert" subtitle={`Rates updated ${timeAgo(rates.updatedAt)}`} right={<OnlineBadge />} />
      <div className="stack stagger" style={{ '--gap': 'var(--sp-5)' }}>
        <div className="conv-stack" style={stagger(0)}>
          <section className="card" aria-label="From currency and amount">
            <div className="conv-top">
              <span className="eyebrow">Amount</span>
              {home.keypad ? (
                <IconButton icon={padOn ? Keyboard : Calculator} label={padOn ? 'Hide calculator keypad' : 'Show calculator keypad'} onClick={() => setPad((p) => !p)} />
              ) : null}
            </div>
            <div className="conv-row" style={{ '--amt-fs': sizeFor(conv.amount.length) }}>
              <button type="button" className="cur-pick" onClick={() => setSheet('from')} aria-label={`From currency ${from}. Change`}>
                <CurrencyFlag code={from} size={32} />
                <span>{from}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              <input
                className="amount-input conv-amount"
                type="text"
                inputMode={padOn ? 'none' : 'decimal'}
                autoComplete="off"
                aria-label={`Amount in ${from}`}
                placeholder="0"
                value={conv.amount}
                onChange={onAmountInput}
              />
            </div>
            {hasOp ? <p className="expr">{expr.replace(OP_RE_G, ' $& ')}</p> : null}
            <p className="conv-caption truncate">
              {getCurrency(from).name}
              {amount > 0 ? ` \u00B7 ${fmt(amount, from)} ${from}` : ' \u00B7 Enter an amount'}
            </p>
            {home.chips ? (
              <div className="chip-row" style={{ marginTop: 'var(--sp-3)' }} role="group" aria-label="Quick amounts">
                {CHIPS.map((c) => (
                  <button key={c} type="button" className={'chip' + (amount === c && !hasOp ? ' active' : '')} onClick={() => { haptic(); setEditingTo(false); commit(String(c)); }}>
                    {fmt(c, from, { decimals: 0 })}
                  </button>
                ))}
              </div>
            ) : null}
            {padOn ? (
              <div className="keypad fade-in" role="group" aria-label="Calculator keypad">
                {KEYS.map((key) => (
                  <button key={key.k} type="button" className={`key ${key.cls || ''}`} aria-label={key.aria} onClick={() => press(key.k)}>
                    {key.icon ? <key.icon size={22} aria-hidden="true" /> : key.label}
                  </button>
                ))}
              </div>
            ) : null}
          </section>

          <div className="swap-wrap">
            <button type="button" className="swap-btn" style={{ transform: `rotate(${rot * 180}deg)` }} onClick={swap} aria-label="Swap currencies" title="Swap (Alt+S)">
              <ArrowUpDown size={20} aria-hidden="true" />
            </button>
          </div>

          <section className="hero-card" aria-label="Converted amount">
            <div className="conv-top">
              <span className="eyebrow">Converted</span>
              <IconButton icon={SlidersHorizontal} label={showFmt ? 'Hide number format options' : 'Show number format options'} onClick={() => setShowFmt((s) => !s)} />
            </div>
            <div className="conv-row" style={{ '--amt-fs': sizeFor(resultText.length) }}>
              <button type="button" className="cur-pick" onClick={() => setSheet('to')} aria-label={`To currency ${to}. Change`}>
                <CurrencyFlag code={to} size={32} />
                <span>{to}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              {editingTo ? (
                <input
                  ref={toRef}
                  className="amount-input conv-amount"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={`Amount in ${to}. Edit to convert in reverse`}
                  value={toText}
                  onChange={onToInput}
                  onBlur={() => setEditingTo(false)}
                />
              ) : (
                <button type="button" className="result-btn" onClick={startEditTo} aria-label={ok ? `${resultText} ${to}. Tap to edit and convert in reverse` : 'Result unavailable'}>
                  {ok ? (
                    <AnimatedNumber className="display-num conv-amount" value={result} format={(v) => fmt(v, to)} />
                  ) : (
                    <span className="display-num conv-amount">{'\u2014'}</span>
                  )}
                </button>
              )}
            </div>
            <p className="conv-caption truncate">
              {getCurrency(to).name}
              {ok ? ` \u00B7 1 ${from} = ${rateFmt(rate, to)} ${to}` : ' \u00B7 Rate unavailable'}
            </p>
            <div className="hero-actions">
              <Button variant="secondary" icon={Copy} onClick={copy}>Copy</Button>
              <Button variant="secondary" icon={Share2} onClick={share}>Share</Button>
              <Button variant="secondary" icon={Bookmark} onClick={save}>Save</Button>
            </div>
          </section>
        </div>

        {showFmt ? (
          <section className="card stack" style={stagger(1)} aria-label="Number format">
            <div className="field">
              <span className="label">Thousand separator and decimal mark</span>
              <Dropdown block label="Number format" value={settings.numberFormat} options={NUMBER_FORMATS} onChange={(v) => updateSettings({ numberFormat: v })} />
            </div>
            <Slider label="Decimal places" value={settings.decimals} min={0} max={8} step={1} onChange={(v) => updateSettings({ decimals: v })} />
            {settings.minorUnits ? <p className="faint" style={{ fontSize: 'var(--fs-xs)' }}>Currency minor units are on, so each currency uses its own standard decimals. Change this in Settings.</p> : null}
          </section>
        ) : null}

        {home.recents && recentList.length > 0 ? (
          <section style={stagger(2)} aria-label="Recent currencies">
            <p className="eyebrow" style={{ marginBottom: 'var(--sp-2)' }}>Recent</p>
            <div className="chip-row">
              {recentList.map((c) => (
                <button key={c} type="button" className="chip" onClick={() => { haptic(); setConvert({ to: c }); }}>{c}</button>
              ))}
            </div>
          </section>
        ) : null}

        {home.details ? (
          <section className="card" style={stagger(3)} aria-label="Rate details">
            <div className="section-head">
              <h2 className="card-title" style={{ margin: 0 }}>Rate details</h2>
              <span className={`badge badge-${st.level === 'fresh' ? 'ok' : st.level === 'aging' ? 'warn' : 'danger'}`}>{st.label}</span>
            </div>
            <div className="kv"><span>Rate</span><span>{ok ? `1 ${from} = ${rateFmt(rate, to)} ${to}` : '\u2014'}</span></div>
            <div className="kv"><span>Inverse</span><span>{ok ? `1 ${to} = ${rateFmt(inverse, from)} ${from}` : '\u2014'}</span></div>
            <div className="kv"><span>Updated</span><span>{formatDateTime(rates.updatedAt)}</span></div>
            <Link className="btn btn-secondary btn-block" style={{ marginTop: 'var(--sp-3)' }} to={`/rates/${from}/${to}`}>
              <TrendingUp size={18} aria-hidden="true" />
              View trend and edit rate
            </Link>
          </section>
        ) : null}

        {home.multi ? (
          <section style={stagger(4)} aria-label="Compare currencies">
            <div className="section-head">
              <h2 className="card-title" style={{ margin: 0 }}>Compare currencies</h2>
              <div className="cluster" style={{ gap: 4 }}>
                <IconButton icon={Star} label="Compare my favorites" onClick={useFavorites} />
                <IconButton icon={Plus} label="Add currencies to compare" onClick={() => setSheet('targets')} />
              </div>
            </div>
            {targets.length === 0 ? (
              <div className="card muted" style={{ fontSize: 'var(--fs-sm)' }}>Add currencies to see several conversions at once.</div>
            ) : (
              <div className="list">
                {targets.map((c) => (
                  <div className="row" key={c}>
                    <button type="button" className="row-main" onClick={() => { haptic(); setConvert({ to: c }); }} aria-label={`Use ${c} as the main target`}>
                      <CurrencyFlag code={c} />
                      <span className="grow stack" style={{ '--gap': '2px' }}>
                        <span className="row-title">{c}</span>
                        <span className="row-sub truncate">{getCurrency(c).name}</span>
                      </span>
                      <span className="display-num target-val">{fmt(convertValue(amount, from, c), c)}</span>
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon" aria-label={`Remove ${c}`} onClick={() => toggleTarget(c)}>
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>

      <CurrencySheet open={sheet === 'from'} onClose={() => setSheet(null)} onSelect={onPick('from')} selected={from} title="From currency" />
      <CurrencySheet open={sheet === 'to'} onClose={() => setSheet(null)} onSelect={onPick('to')} selected={to} title="To currency" />
      <CurrencySheet open={sheet === 'targets'} onClose={() => setSheet(null)} onSelect={toggleTarget} selected={conv.targets} multiple exclude={excludeFrom} title="Compare currencies" />
    </>
  );
}
