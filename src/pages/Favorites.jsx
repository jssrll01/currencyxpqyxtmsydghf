import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, GripVertical, Pin, PinOff, Plus, Search, Star, Trash2, TrendingUp, X } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import CurrencyFlag from '../components/CurrencyFlag.jsx';
import CurrencySheet from '../components/CurrencySheet.jsx';
import Dropdown from '../components/Dropdown.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Button, { IconButton } from '../components/Button.jsx';
import { Sheet } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { useApp } from '../store/AppContext.jsx';
import { REGIONS, getCurrency } from '../data/currencies.js';
import { searchCurrencies } from '../lib/search.js';
import { haptic } from '../lib/haptics.js';
import { stagger } from '../hooks/hooks.js';

const MODES = [
  { value: 'manual', label: 'Order: Manual' },
  { value: 'code', label: 'Order: Code' },
  { value: 'name', label: 'Order: Name' },
  { value: 'region', label: 'Order: Region' }
];

export default function Favorites() {
  return (
    <Boot kind="list">
      <FavoritesView />
    </Boot>
  );
}

function FavoritesView() {
  const { favorites, toggleFavorite, togglePin, reorderFavorites, rateOf, fmt, settings, setConvert } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const base = settings.baseCurrency;
  const [mode, setMode] = useState('manual');
  const [q, setQ] = useState('');
  const [add, setAdd] = useState(false);
  const [active, setActive] = useState(null);
  const [dragCode, setDragCode] = useState(null);
  const [order, setOrder] = useState(null);
  const rowRefs = useRef({});
  const lastActive = useRef(null);
  if (active) lastActive.current = active;
  const shownCode = active || lastActive.current;

  const items = useMemo(() => {
    let list = favorites.map((f) => ({ ...f, c: getCurrency(f.code) }));
    const s = q.trim();
    if (s) {
      const hits = new Set(searchCurrencies(list.map((x) => x.c), s).map((c) => c.code));
      list = list.filter((x) => hits.has(x.code));
    }
    if (mode === 'code') list.sort((a, b) => a.code.localeCompare(b.code));
    else if (mode === 'name') list.sort((a, b) => a.c.name.localeCompare(b.c.name));
    else if (mode === 'region') list.sort((a, b) => REGIONS.indexOf(a.c.region) - REGIONS.indexOf(b.c.region) || a.code.localeCompare(b.code));
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [favorites, q, mode]);

  const byCode = useMemo(() => Object.fromEntries(items.map((i) => [i.code, i])), [items]);
  const codes = order || items.map((i) => i.code);
  const canDrag = mode === 'manual' && !q.trim();

  const startDrag = (e, code) => {
    if (!canDrag) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    setDragCode(code);
    setOrder(items.map((i) => i.code));
    haptic();
  };
  const moveDrag = (e) => {
    if (!dragCode || !order) return;
    const others = order.filter((c) => c !== dragCode);
    let idx = others.length;
    for (let i = 0; i < others.length; i++) {
      const el = rowRefs.current[others[i]];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) { idx = i; break; }
    }
    const next = [...others];
    next.splice(idx, 0, dragCode);
    if (next.join() !== order.join()) { setOrder(next); haptic(); }
  };
  const endDrag = () => {
    if (order) reorderFavorites(order);
    setDragCode(null);
    setOrder(null);
  };
  const nudge = (e, code) => {
    if (!canDrag || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const list = items.map((i) => i.code);
    const i = list.indexOf(code);
    const j = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    reorderFavorites(list);
  };

  const act = (fn) => () => { const code = active; setActive(null); fn(code); };
  const useAsTarget = act((code) => { setConvert(code === base ? { from: code } : { to: code }); navigate('/'); });
  const viewRate = act((code) => navigate(`/rates/${base}/${code}`));
  const pin = act((code) => { togglePin(code); haptic(); });
  const remove = act((code) => {
    const was = favorites.find((f) => f.code === code);
    toggleFavorite(code);
    toast(`${code} removed`, { type: 'info', action: { label: 'Undo', onClick: () => { toggleFavorite(code); if (was && was.pinned) togglePin(code); } } });
  });

  const rows = [];
  let lastRegion = null;
  codes.forEach((code) => {
    const it = byCode[code];
    if (!it) return;
    if (mode === 'region' && it.c.region !== lastRegion) {
      lastRegion = it.c.region;
      rows.push(<div key={'g-' + lastRegion} className="eyebrow group-label">{lastRegion}</div>);
    }
    const rateLine = code === base ? 'Default base currency' : `1 ${base} = ${fmt(rateOf(base, code), code, { decimals: 4 })}`;
    rows.push(
      <div key={code} ref={(el) => { if (el) rowRefs.current[code] = el; else delete rowRefs.current[code]; }} className={'row fav-row' + (dragCode === code ? ' dragging' : '')}>
        {canDrag ? (
          <button
            type="button"
            className="grip"
            aria-label={`Reorder ${code}. Drag, or use the up and down arrow keys`}
            onPointerDown={(e) => startDrag(e, code)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => nudge(e, code)}
          >
            <GripVertical size={18} aria-hidden="true" />
          </button>
        ) : <span style={{ width: 8 }} />}
        <button type="button" className="fav-main" onClick={() => setActive(code)} aria-label={`${it.c.name}. Open actions`}>
          <CurrencyFlag code={code} />
          <span className="grow stack" style={{ '--gap': '2px' }}>
            <span className="row-title">{code}</span>
            <span className="row-sub truncate">{it.c.name} {'\u00B7'} {rateLine}</span>
          </span>
          {it.pinned ? <Pin size={16} color="var(--accent)" aria-label="Pinned" /> : null}
        </button>
      </div>
    );
  });

  return (
    <>
      <PageHeader title="Favorites" subtitle={`${favorites.length} saved ${favorites.length === 1 ? 'currency' : 'currencies'}`} right={<IconButton icon={Plus} label="Add favorites" variant="secondary" onClick={() => setAdd(true)} />} />
      {favorites.length === 0 ? (
        <EmptyState icon={Star} title="No favorites yet" text="Save the currencies you use most so they are always one tap away." action={<Button variant="primary" icon={Plus} onClick={() => setAdd(true)}>Add favorites</Button>} />
      ) : (
        <div className="stack stagger" style={{ '--gap': 'var(--sp-4)' }}>
          <div className="stack" style={{ ...stagger(0), '--gap': 'var(--sp-3)' }}>
            <div className="search">
              <Search size={18} aria-hidden="true" />
              <input className="input" type="text" inputMode="search" autoComplete="off" spellCheck={false} placeholder="Search favorites" aria-label="Search favorites" value={q} onChange={(e) => setQ(e.target.value)} />
              {q ? <button type="button" className="btn btn-ghost btn-icon search-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={18} aria-hidden="true" /></button> : null}
            </div>
            <Dropdown label="Order favorites" value={mode} options={MODES} onChange={setMode} />
          </div>
          <div style={stagger(1)}>
            {rows.length === 0 ? <EmptyState icon={Search} title="No matches" text="None of your favorites match that search." /> : <div className="list">{rows}</div>}
            <p className="faint" style={{ fontSize: 'var(--fs-xs)', marginTop: 'var(--sp-3)' }}>
              {canDrag ? 'Drag the handle to reorder. Pinned currencies always stay on top.' : 'Switch to Manual order and clear the search to drag and reorder.'}
            </p>
          </div>
        </div>
      )}

      <CurrencySheet open={add} onClose={() => setAdd(false)} onSelect={toggleFavorite} selected={favorites.map((f) => f.code)} multiple max={160} title="Edit favorites" />

      <Sheet open={!!active} onClose={() => setActive(null)} title={shownCode ? `${shownCode} \u00B7 ${getCurrency(shownCode).name}` : ''}>
        <div className="list">
          <button type="button" className="row tappable" onClick={useAsTarget}><ArrowLeftRight size={20} aria-hidden="true" /><span className="row-title">Convert to this currency</span></button>
          {shownCode && shownCode !== base ? <button type="button" className="row tappable" onClick={viewRate}><TrendingUp size={20} aria-hidden="true" /><span className="row-title">View rate and trend</span></button> : null}
          <button type="button" className="row tappable" onClick={pin}>
            {shownCode && favorites.find((f) => f.code === shownCode && f.pinned) ? <PinOff size={20} aria-hidden="true" /> : <Pin size={20} aria-hidden="true" />}
            <span className="row-title">{shownCode && favorites.find((f) => f.code === shownCode && f.pinned) ? 'Unpin' : 'Pin to top'}</span>
          </button>
          <button type="button" className="row tappable" onClick={remove} style={{ color: 'var(--danger)' }}><Trash2 size={20} aria-hidden="true" /><span className="row-title">Remove from favorites</span></button>
        </div>
      </Sheet>
    </>
  );
}
