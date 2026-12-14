import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Database, Download, HelpCircle, Info, Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import CurrencyFlag from '../components/CurrencyFlag.jsx';
import CurrencySheet from '../components/CurrencySheet.jsx';
import Dropdown from '../components/Dropdown.jsx';
import Segmented from '../components/Segmented.jsx';
import Slider from '../components/Slider.jsx';
import Toggle from '../components/Toggle.jsx';
import Button from '../components/Button.jsx';
import { useToast } from '../components/Toast.jsx';
import { useConfirm } from '../components/Confirm.jsx';
import { useApp } from '../store/AppContext.jsx';
import { NUMBER_FORMATS } from '../lib/format.js';
import { usePwa } from '../lib/pwa.js';
import { stagger } from '../hooks/hooks.js';
import { ChevronDown } from 'lucide-react';

const THEMES = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon }
];
const DENSITY = [{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfy' }, { value: 'spacious', label: 'Spacious' }];
const ROUNDING = [{ value: 'sharp', label: 'Sharp' }, { value: 'soft', label: 'Soft' }, { value: 'round', label: 'Round' }];
const MOTION = [{ value: 'full', label: 'Full' }, { value: 'reduced', label: 'Reduced' }, { value: 'off', label: 'Off' }];
const ACCENT = ['Soft', 'Balanced', 'Vivid'];
const HOME = [
  ['chips', 'Quick amount chips'],
  ['keypad', 'Calculator keypad'],
  ['recents', 'Recent currencies'],
  ['details', 'Rate details'],
  ['multi', 'Compare currencies']
];

function Row({ title, sub, children }) {
  return (
    <div className="row">
      <div className="grow stack" style={{ '--gap': '2px' }}>
        <span className="row-title">{title}</span>
        {sub ? <span className="row-sub">{sub}</span> : null}
      </div>
      {children}
    </div>
  );
}
function Block({ title, children }) {
  return (
    <div className="row col">
      <span className="row-title">{title}</span>
      {children}
    </div>
  );
}
function Section({ title, i, children }) {
  return (
    <section className="stack" style={{ ...stagger(i), '--gap': 'var(--sp-2)' }}>
      <h2 className="eyebrow section-title">{title}</h2>
      <div className="list">{children}</div>
    </section>
  );
}

export default function Settings() {
  return (
    <Boot kind="list">
      <SettingsView />
    </Boot>
  );
}

function SettingsView() {
  const { settings, updateSettings, resetSettings, conv, setConvert, fmt } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const pwa = usePwa();
  const [sheet, setSheet] = useState(null);

  const setBase = (code) => {
    updateSettings({ baseCurrency: code });
    setConvert(code === conv.to ? { from: code, to: conv.from } : { from: code });
  };
  const setTarget = (code) => {
    updateSettings({ targetCurrency: code });
    setConvert(code === conv.from ? { to: code, from: conv.to } : { to: code });
  };
  const reset = async () => {
    const go = await confirm({ title: 'Reset settings?', message: 'Appearance, number format and layout options return to their defaults. Your history, favorites and rates are kept.', confirmLabel: 'Reset settings', danger: true });
    if (!go) return;
    resetSettings();
    toast('Settings reset', { type: 'success' });
  };
  const install = async () => {
    const r = await pwa.promptInstall();
    if (r === 'accepted') toast('Installing \u20ACurrency', { type: 'success' });
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Personalize \u20ACurrency" />
      <div className="stack stagger" style={{ '--gap': 'var(--sp-6)' }}>
        <Section title="Appearance" i={0}>
          <Block title="Theme"><Segmented label="Theme" value={settings.theme} options={THEMES} onChange={(v) => updateSettings({ theme: v })} /></Block>
          <div className="row col"><Slider label="Accent intensity" value={settings.accentIntensity} min={1} max={3} step={1} format={(v) => ACCENT[v - 1]} onChange={(v) => updateSettings({ accentIntensity: v })} /></div>
          <div className="row col"><Slider label="Text size" value={settings.fontSize} min={85} max={130} step={5} format={(v) => v + '%'} onChange={(v) => updateSettings({ fontSize: v })} /></div>
          <Block title="Density"><Segmented label="Density" value={settings.density} options={DENSITY} onChange={(v) => updateSettings({ density: v })} /></Block>
          <Block title="Corner style"><Segmented label="Corner style" value={settings.rounding} options={ROUNDING} onChange={(v) => updateSettings({ rounding: v })} /></Block>
          <Block title="Animation level"><Segmented label="Animation level" value={settings.animation} options={MOTION} onChange={(v) => updateSettings({ animation: v })} /></Block>
        </Section>

        <Section title="Numbers" i={1}>
          <Row title="Number format" sub="Thousand separator and decimal mark">
            <Dropdown label="Number format" value={settings.numberFormat} options={NUMBER_FORMATS} onChange={(v) => updateSettings({ numberFormat: v })} />
          </Row>
          <div className="row col"><Slider label="Decimal places" value={settings.decimals} min={0} max={8} step={1} onChange={(v) => updateSettings({ decimals: v })} /></div>
          <Row title="Smart decimals" sub="Show extra digits for very small values"><Toggle label="Smart decimals" checked={settings.smartDecimals} onChange={(v) => updateSettings({ smartDecimals: v })} /></Row>
          <Row title="Currency minor units" sub="Use each currency's standard decimals"><Toggle label="Currency minor units" checked={settings.minorUnits} onChange={(v) => updateSettings({ minorUnits: v })} /></Row>
          <Row title="Preview" sub="Large and small sample values">
            <span className="display-num" style={{ textAlign: 'right' }}>{fmt(1234567.891)}<br /><span className="faint" style={{ fontSize: 'var(--fs-xs)' }}>{fmt(0.004567)}</span></span>
          </Row>
        </Section>

        <Section title="Defaults" i={2}>
          <Row title="Default base currency">
            <button type="button" className="cur-pick" onClick={() => setSheet('base')} aria-label={`Default base currency ${settings.baseCurrency}. Change`}><CurrencyFlag code={settings.baseCurrency} size={32} /><span>{settings.baseCurrency}</span><ChevronDown size={16} aria-hidden="true" /></button>
          </Row>
          <Row title="Default target currency">
            <button type="button" className="cur-pick" onClick={() => setSheet('target')} aria-label={`Default target currency ${settings.targetCurrency}. Change`}><CurrencyFlag code={settings.targetCurrency} size={32} /><span>{settings.targetCurrency}</span><ChevronDown size={16} aria-hidden="true" /></button>
          </Row>
        </Section>

        <Section title="Behavior" i={3}>
          <Row title="Haptic feedback" sub="Short vibration on taps, where supported"><Toggle label="Haptic feedback" checked={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} /></Row>
          <Row title="Auto-save history" sub="Save conversions after you pause"><Toggle label="Auto-save history" checked={settings.autoSaveHistory} onChange={(v) => updateSettings({ autoSaveHistory: v })} /></Row>
        </Section>

        <Section title="Converter layout" i={4}>
          {HOME.map(([key, label]) => (
            <Row key={key} title={label}><Toggle label={label} checked={settings.home[key]} onChange={(v) => updateSettings({ home: { [key]: v } })} /></Row>
          ))}
        </Section>

        <Section title="App" i={5}>
          {pwa.installed ? (
            <Row title="Installed" sub="Running as an installed app"><span className="badge badge-ok">Ready</span></Row>
          ) : pwa.canInstall ? (
            <Row title="Install app" sub="Add \u20ACurrency to your home screen"><Button variant="primary" size="sm" icon={Download} onClick={install}>Install</Button></Row>
          ) : pwa.ios ? (
            <Row title="Install app" sub="Tap Share, then Add to Home Screen" />
          ) : null}
          <Link className="row tappable" to="/settings/data"><Database size={20} aria-hidden="true" /><span className="grow row-title">Data and storage</span><ChevronRight size={16} color="var(--text-3)" aria-hidden="true" /></Link>
          <Link className="row tappable" to="/about"><Info size={20} aria-hidden="true" /><span className="grow row-title">About</span><ChevronRight size={16} color="var(--text-3)" aria-hidden="true" /></Link>
          <button type="button" className="row tappable" onClick={() => updateSettings({ onboarded: false })}><HelpCircle size={20} aria-hidden="true" /><span className="grow row-title">Replay introduction</span></button>
          <button type="button" className="row tappable" onClick={reset} style={{ color: 'var(--danger)' }}><RotateCcw size={20} aria-hidden="true" /><span className="grow row-title">Reset settings</span></button>
        </Section>
      </div>

      <CurrencySheet open={sheet === 'base'} onClose={() => setSheet(null)} onSelect={setBase} selected={settings.baseCurrency} title="Default base currency" />
      <CurrencySheet open={sheet === 'target'} onClose={() => setSheet(null)} onSelect={setTarget} selected={settings.targetCurrency} title="Default target currency" />
    </>
  );
}
