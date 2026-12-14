import { useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { Sheet } from './Modal.jsx';
import Button from './Button.jsx';
import Dropdown from './Dropdown.jsx';
import Toggle from './Toggle.jsx';
import CurrencyFlag from './CurrencyFlag.jsx';
import EmptyState from './EmptyState.jsx';
import { CURRENCIES, REGIONS } from '../data/currencies.js';
import { searchCurrencies } from '../lib/search.js';
import { useApp } from '../store/AppContext.jsx';
import { haptic } from '../lib/haptics.js';

const SORTERS = {
  code: (a, b) => a.code.localeCompare(b.code),
  name: (a, b) => a.name.localeCompare(b.name),
  region: (a, b) => REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region) || a.code.localeCompare(b.code)
};
const TABS = [['all', 'All'], ['favorites', 'Favorites'], ['recent', 'Recent']];
const SORT_OPTIONS = [{ value: 'code', label: 'Sort: Code' }, { value: 'name', label: 'Sort: Name' }, { value: 'region', label: 'Sort: Region' }];

export default function CurrencySheet({ open, onClose, onSelect, selected, multiple = false, title = 'Select currency', exclude = [], max = 8 }) {
  const { favorites, recents, settings, updateSettings, pushRecent } = useApp();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  useEffect(() => { if (open) setQ(''); }, [open]);

  const selSet = useMemo(() => new Set(Array.isArray(selected) ? selected : selected ? [selected] : []), [selected]);

  const view = useMemo(() => {
    const pinned = new Set(favorites.filter((f) => f.pinned).map((f) => f.code));
    let base = CURRENCIES.filter((c) => !exclude.includes(c.code));
    if (tab === 'favorites') {
      const order = [...favorites].sort((a, b) => Number(b.pinned) - Number(a.pinned)).map((f) => f.code);
      base = order.map((code) => base.find((c) => c.code === code)).filter(Boolean);
    } else if (tab === 'recent') {
      base = recents.map((code) => base.find((c) => c.code === code)).filter(Boolean);
    }
    if (q.trim()) return { flat: searchCurrencies(base, q) };
    if (tab !== 'all') return { flat: base };
    const sorted = [...base].sort(SORTERS[settings.sortCurrencies] || SORTERS.code);
    sorted.sort((a, b) => Number(pinned.has(b.code)) - Number(pinned.has(a.code)));
    if (settings.groupByRegion) {
      const groups = REGIONS.map((r) => ({ region: r, items: sorted.filter((c) => c.region === r) })).filter((g) => g.items.length);
      return { groups };
    }
    return { flat: sorted };
  }, [q, tab, favorites, recents, settings.sortCurrencies, settings.groupByRegion, exclude]);

  const pick = (code) => {
    haptic();
    if (multiple) {
      if (!selSet.has(code) && selSet.size >= max) return;
      onSelect(code);
      return;
    }
    pushRecent(code);
    onSelect(code);
    onClose();
  };

  const row = (c) => {
    const isSel = selSet.has(c.code);
    return (
      <button key={c.code} type="button" role="option" aria-selected={isSel} className={'cur-row' + (isSel ? ' selected' : '')} onClick={() => pick(c.code)}>
        <CurrencyFlag code={c.code} />
        <span className="cur-main"><strong>{c.code}</strong><small>{c.name}</small></span>
        <span className="cur-symbol">{c.symbol}</span>
        {isSel ? <Check size={18} color="var(--accent)" aria-hidden="true" /> : null}
      </button>
    );
  };
  const empty = (view.flat && view.flat.length === 0) || (view.groups && view.groups.length === 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={multiple ? <Button variant="primary" block onClick={onClose}>{`Done (${selSet.size}/${max})`}</Button> : null}
    >
      <div className="sheet-tools">
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input className="input" type="text" inputMode="search" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Search code, name or symbol" aria-label="Search currencies" value={q} onChange={(e) => setQ(e.target.value)} />
          {q ? <button type="button" className="btn btn-ghost btn-icon search-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={18} aria-hidden="true" /></button> : null}
        </div>
        <div className="chip-row" role="tablist" aria-label="Currency lists">
          {TABS.map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} className={'chip' + (tab === v ? ' active' : '')} onClick={() => setTab(v)}>{l}</button>
          ))}
        </div>
        {tab === 'all' && !q.trim() ? (
          <div className="cluster between">
            <Dropdown label="Sort currencies" value={settings.sortCurrencies} options={SORT_OPTIONS} onChange={(v) => updateSettings({ sortCurrencies: v })} />
            <span className="cluster" style={{ flexWrap: 'nowrap' }}>
              <span className="label">Group by region</span>
              <Toggle label="Group by region" checked={settings.groupByRegion} onChange={(v) => updateSettings({ groupByRegion: v })} />
            </span>
          </div>
        ) : null}
      </div>
      <div role="listbox" aria-label="Currencies" aria-multiselectable={multiple}>
        {empty ? (
          <EmptyState icon={Search} title="No currencies found" text={tab === 'all' ? 'Try a different code, name or symbol.' : 'Nothing here yet. Use All to browse every currency.'} />
        ) : view.groups ? (
          view.groups.map((g) => (
            <div key={g.region}>
              <div className="eyebrow group-label">{g.region}</div>
              {g.items.map(row)}
            </div>
          ))
        ) : (
          view.flat.map(row)
        )}
      </div>
    </Sheet>
  );
}
