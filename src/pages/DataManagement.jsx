import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Download, Eraser, HardDrive, RotateCcw, Trash2, Upload } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import FilePicker from '../components/FilePicker.jsx';
import Button from '../components/Button.jsx';
import { useToast } from '../components/Toast.jsx';
import { useConfirm } from '../components/Confirm.jsx';
import { useApp } from '../store/AppContext.jsx';
import { usage } from '../lib/storage.js';
import { downloadFile, formatBytes } from '../lib/format.js';
import { stagger } from '../hooks/hooks.js';

const NAMES = {
  settings: 'Settings',
  rates: 'Exchange rates',
  snapshots: 'Rate snapshots',
  favorites: 'Favorites',
  history: 'History',
  recents: 'Recent currencies',
  convert: 'Converter state',
  pwa: 'App prompts'
};

export default function DataManagement() {
  return (
    <Boot kind="cards">
      <DataView />
    </Boot>
  );
}

function DataView() {
  const { settings, rates, snapshots, favorites, history, recents, conv, exportBackup, importBackup, clearCache, resetRates, clearHistory, resetApp } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [u, setU] = useState(() => usage());

  useEffect(() => {
    const t = setTimeout(() => setU(usage()), 120);
    return () => clearTimeout(t);
  }, [settings, rates, snapshots, favorites, history, recents, conv]);

  const pct = Math.min(100, (u.used / u.quota) * 100);

  const backup = () => {
    const ok = downloadFile(`currency-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportBackup(), null, 2));
    toast(ok ? 'Backup downloaded' : 'Could not create the backup', { type: ok ? 'success' : 'error' });
  };
  const restore = async (text, file, error) => {
    if (!text) { toast(error === 'too_large' ? 'That file is larger than 5 MB' : 'That file could not be read', { type: 'error' }); return; }
    let obj;
    try { obj = JSON.parse(text); } catch (e) { toast('That file is not valid JSON', { type: 'error' }); return; }
    const go = await confirm({ title: 'Restore this backup?', message: 'This replaces your current settings, rates, favorites and history.', confirmLabel: 'Restore' });
    if (!go) return;
    const res = importBackup(obj);
    toast(res.ok ? 'Backup restored' : res.error, { type: res.ok ? 'success' : 'error' });
  };
  const doClearCache = async () => {
    const go = await confirm({ title: 'Clear cache?', message: 'Removes rate snapshots (trend history), recent currencies and runtime caches. Your favorites, history and settings stay.', confirmLabel: 'Clear cache', danger: true });
    if (!go) return;
    await clearCache();
    toast('Cache cleared', { type: 'success' });
  };
  const doResetRates = async () => {
    const go = await confirm({ title: 'Reset rates?', message: 'Every rate returns to the bundled dataset.', confirmLabel: 'Reset rates', danger: true });
    if (!go) return;
    resetRates();
    toast('Rates reset to defaults', { type: 'success' });
  };
  const doClearHistory = async () => {
    const go = await confirm({ title: 'Clear history?', message: `This removes all ${history.length} saved conversions.`, confirmLabel: 'Clear history', danger: true });
    if (!go) return;
    clearHistory();
    toast('History cleared', { type: 'success' });
  };
  const doReset = async () => {
    const go = await confirm({ title: 'Reset the whole app?', message: 'This erases all settings, favorites, history and rate edits on this device. It cannot be undone.', confirmLabel: 'Erase everything', danger: true });
    if (!go) return;
    resetApp();
    toast('App reset', { type: 'success' });
    navigate('/');
  };

  return (
    <>
      <PageHeader back title="Data and storage" subtitle="Everything stays on this device" />
      <div className="stack stagger" style={{ '--gap': 'var(--sp-4)' }}>
        <section className="card stack" style={stagger(0)} aria-label="Storage usage">
          <div className="cluster between" style={{ flexWrap: 'nowrap' }}>
            <div className="cluster" style={{ flexWrap: 'nowrap' }}><HardDrive size={20} color="var(--accent)" aria-hidden="true" /><span className="row-title">Storage used</span></div>
            <span className="display-num">{formatBytes(u.used)}</span>
          </div>
          <div className={'meter' + (pct > 80 ? ' warn' : '')} role="progressbar" aria-label="Storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <span style={{ transform: `scaleX(${Math.max(pct, 1) / 100})` }} />
          </div>
          <p className="faint" style={{ fontSize: 'var(--fs-xs)' }}>{pct.toFixed(1)}% of an estimated {formatBytes(u.quota)} browser limit.</p>
          {!u.persistent ? (
            <div className="badge badge-warn" role="alert"><AlertTriangle size={14} aria-hidden="true" />Browser storage is unavailable. Data is kept in memory only.</div>
          ) : null}
          <div>
            {u.items.map((it) => (
              <div className="kv" key={it.key}><span>{NAMES[it.key] || it.key}</span><span>{formatBytes(it.bytes)}</span></div>
            ))}
          </div>
        </section>

        <section className="card stack" style={stagger(1)} aria-label="Backup and restore">
          <h2 className="card-title" style={{ margin: 0 }}>Backup and restore</h2>
          <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>Save everything to a JSON file, or restore one you saved before.</p>
          <div className="action-row">
            <Button variant="primary" icon={Download} onClick={backup}>Download backup</Button>
            <FilePicker accept=".json,application/json" icon={Upload} onFile={restore}>Restore backup</FilePicker>
          </div>
        </section>

        <section className="card stack" style={stagger(2)} aria-label="Maintenance">
          <h2 className="card-title" style={{ margin: 0 }}>Maintenance</h2>
          <div className="action-row">
            <Button icon={Eraser} onClick={doClearCache}>Clear cache</Button>
            <Button icon={RotateCcw} onClick={doResetRates}>Reset rates</Button>
            <Button icon={Trash2} onClick={doClearHistory} disabled={!history.length}>Clear history</Button>
          </div>
          <hr className="divider" />
          <Button variant="danger" icon={AlertTriangle} onClick={doReset}>Reset entire app</Button>
        </section>
      </div>
    </>
  );
}
