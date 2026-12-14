import { useState } from 'react';
import { ArrowRight, ChevronDown, Globe, Moon, ShieldCheck, Sun, Monitor, WifiOff } from 'lucide-react';
import Button from './Button.jsx';
import Segmented from './Segmented.jsx';
import CurrencyFlag from './CurrencyFlag.jsx';
import CurrencySheet from './CurrencySheet.jsx';
import TextReveal from './TextReveal.jsx';
import { useApp } from '../store/AppContext.jsx';

const STEPS = 3;
const THEMES = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon }
];
const FEATURES = [
  { icon: WifiOff, title: 'Works fully offline', text: 'Rates are stored on your device, so conversions never need a connection.' },
  { icon: Globe, title: '150+ currencies', text: 'Search, favorite and compare currencies from every region.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Your history and settings never leave this device.' }
];

export default function Onboarding() {
  const { settings, updateSettings, setConvert } = useApp();
  const [step, setStep] = useState(0);
  const [base, setBase] = useState(settings.baseCurrency);
  const [target, setTarget] = useState(settings.targetCurrency);
  const [sheet, setSheet] = useState(null);

  const skip = () => updateSettings({ onboarded: true });
  const finish = () => {
    const t = target === base ? settings.targetCurrency : target;
    updateSettings({ onboarded: true, baseCurrency: base, targetCurrency: t });
    setConvert({ from: base, to: t === base ? 'EUR' : t });
  };
  const next = () => { if (step >= STEPS - 1) finish(); else setStep(step + 1); };
  const pickBase = (c) => { if (c === target) setTarget(base); setBase(c); };
  const pickTarget = (c) => { if (c === base) setBase(target); setTarget(c); };

  return (
    <div className="onboard" role="dialog" aria-modal="true" aria-label="Welcome to \u20ACurrency">
      <div className="onboard-inner">
        <div className="onboard-top">
          <div className="onboard-dots" aria-hidden="true">
            {[0, 1, 2].map((i) => <span key={i} className={i === step ? 'on' : ''} />)}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={skip}>Skip</button>
        </div>

        <div className="onboard-body page-enter" key={step}>
          {step === 0 ? (
            <>
              <div className="onb-mark" aria-hidden="true">{'\u20AC'}</div>
              <TextReveal as="h1" text={'Welcome to \u20ACurrency'} />
              <p className="muted">A fast, private currency converter that keeps working with no internet connection.</p>
              <div className="stack">
                {FEATURES.map((f) => (
                  <div className="feat" key={f.title}>
                    <span className="feat-ic"><f.icon size={22} aria-hidden="true" /></span>
                    <div className="stack" style={{ '--gap': '2px' }}>
                      <span className="row-title">{f.title}</span>
                      <span className="row-sub">{f.text}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {step === 1 ? (
            <>
              <TextReveal as="h1" text="Choose your currencies" />
              <p className="muted">Pick the currency you usually convert from and the one you convert to. You can change them anytime.</p>
              <div className="stack">
                <div className="cluster between" style={{ flexWrap: 'nowrap' }}>
                  <span className="label">From</span>
                  <button type="button" className="cur-pick" onClick={() => setSheet('base')} aria-label={`From currency ${base}. Change`}><CurrencyFlag code={base} size={32} /><span>{base}</span><ChevronDown size={16} aria-hidden="true" /></button>
                </div>
                <div className="cluster between" style={{ flexWrap: 'nowrap' }}>
                  <span className="label">To</span>
                  <button type="button" className="cur-pick" onClick={() => setSheet('target')} aria-label={`To currency ${target}. Change`}><CurrencyFlag code={target} size={32} /><span>{target}</span><ChevronDown size={16} aria-hidden="true" /></button>
                </div>
              </div>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <TextReveal as="h1" text="Pick your look" />
              <p className="muted">Choose a theme. It applies right away, and you can fine-tune everything in Settings.</p>
              <Segmented label="Theme" value={settings.theme} options={THEMES} onChange={(v) => updateSettings({ theme: v })} />
              <p className="faint" style={{ fontSize: 'var(--fs-xs)' }}>Tip: the bundled rates are a snapshot. Refresh them online or paste fresh JSON from the Rates tab.</p>
            </>
          ) : null}
        </div>

        <div className="onboard-foot">
          {step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button> : <span />}
          <Button variant="primary" size="lg" iconRight={ArrowRight} onClick={next}>{step === STEPS - 1 ? 'Get started' : 'Continue'}</Button>
        </div>
      </div>
      <CurrencySheet open={sheet === 'base'} onClose={() => setSheet(null)} onSelect={pickBase} selected={base} title="From currency" />
      <CurrencySheet open={sheet === 'target'} onClose={() => setSheet(null)} onSelect={pickTarget} selected={target} title="To currency" />
    </div>
  );
}
