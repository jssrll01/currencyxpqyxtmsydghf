import { CURRENCIES, BUNDLED_AT } from '../data/currencies.js';
import { SCHEMA_VERSION, isPersistent } from '../lib/storage.js';
import { formatDateTime } from '../lib/format.js';
import { usePwa } from '../lib/pwa.js';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Button from '../components/Button.jsx';
import { stagger } from '../hooks/hooks.js';
import { Download } from 'lucide-react';

const VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
const BUILT = typeof __BUILD_DATE__ !== 'undefined' ? __BUILD_DATE__ : '';

const SHORTCUTS = [
  ['Alt + 1 to 5', 'Go to Convert, Rates, Favorites, History, Settings'],
  ['Alt + S', 'Swap currencies on the converter'],
  ['Alt + C', 'Copy the current result'],
  ['Esc', 'Close a sheet, dialog or menu'],
  ['Arrow keys', 'Move in menus, sliders and reorder handles']
];

export default function About() {
  return (
    <Boot kind="cards">
      <AboutView />
    </Boot>
  );
}

function AboutView() {
  const pwa = usePwa();
  const offlineReady = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
  return (
    <>
      <PageHeader back title="About" subtitle={`\u20ACurrency version ${VERSION}`} />
      <div className="stack stagger" style={{ '--gap': 'var(--sp-4)' }}>
        <section className="card stack" style={stagger(0)}>
          <div className="about-mark" aria-hidden="true">{'\u20AC'}</div>
          <h2 style={{ fontSize: 'var(--fs-xl)' }}>{'\u20AC'}urrency</h2>
          <p className="muted">An offline-first currency converter. Rates live on your device, your data never leaves it, and the whole app works without a connection once it has loaded.</p>
          {!pwa.installed && pwa.canInstall ? <div><Button variant="primary" icon={Download} onClick={pwa.promptInstall}>Install app</Button></div> : null}
        </section>
        <section className="card" style={stagger(1)} aria-label="Version information">
          <h2 className="card-title">Version info</h2>
          <div className="kv"><span>App version</span><span>{VERSION}</span></div>
          <div className="kv"><span>Build date</span><span>{BUILT ? formatDateTime(Date.parse(BUILT)) : 'Development'}</span></div>
          <div className="kv"><span>Data schema</span><span>v{SCHEMA_VERSION}</span></div>
          <div className="kv"><span>Currencies</span><span>{CURRENCIES.length}</span></div>
          <div className="kv"><span>Bundled rates dated</span><span>{formatDateTime(BUNDLED_AT)}</span></div>
          <div className="kv"><span>Local storage</span><span>{isPersistent() ? 'Available' : 'Memory only'}</span></div>
          <div className="kv"><span>Offline cache</span><span>{offlineReady ? 'Active' : 'Not active yet'}</span></div>
          <div className="kv"><span>Installed</span><span>{pwa.installed ? 'Yes' : 'No'}</span></div>
        </section>
        <section className="card" style={stagger(2)} aria-label="Keyboard shortcuts">
          <h2 className="card-title">Keyboard shortcuts</h2>
          {SHORTCUTS.map(([k, d]) => (
            <div className="kv" key={k}><span><kbd>{k}</kbd></span><span style={{ fontWeight: 500 }}>{d}</span></div>
          ))}
        </section>
        <p className="faint" style={{ fontSize: 'var(--fs-xs)', textAlign: 'center' }}>Rates are indicative and for convenience only. Not financial advice.</p>
      </div>
    </>
  );
}
