import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftRight, Pencil, Star, TrendingDown, TrendingUp } from 'lucide-react';
import Boot from '../components/Boot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import CurrencyFlag from '../components/CurrencyFlag.jsx';
import AnimatedNumber from '../components/AnimatedNumber.jsx';
import Sparkline from '../components/Sparkline.jsx';
import Button from '../components/Button.jsx';
import { Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { useApp } from '../store/AppContext.jsx';
import { CODES, getCurrency } from '../data/currencies.js';
import { percentChange, sparkSeries } from '../lib/convert.js';
import { formatDateTime, sanitizeAmount } from '../lib/format.js';
import { trimNum } from '../lib/num.js';
import { stagger } from '../hooks/hooks.js';

const AMOUNTS = [1, 5, 10, 50, 100, 500, 1000, 10000];
const SOURCES = { bundled: 'Bundled dataset', manual: 'Edited manually', online: 'Online update', import: 'Imported JSON' };

export default function RateDetail() {
  return (
    <Boot kind="cards">
      <Guard />
    </Boot>
  );
}

function Guard() {
  const params = useParams();
  const from = String(params.from || '').toUpperCase();
  const to = String(params.to || '').toUpperCase();
  if (!CODES.has(from) || !CODES.has(to) || from === to) return <Navigate to="/rates" replace />;
  return <DetailView from={from} to={to} />;
}

function DetailView({ from, to }) {
  const { rates, snapshots, rateOf, fmt, convertValue, setCrossRate, setConvert, favorites, toggleFavorite } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const rate = rateOf(from, to);
  const inverse = rateOf(to, from);
  const series = useMemo(() => sparkSeries(from, to, rates.values, snapshots), [from, to, rates.values, snapshots]);
  const change = percentChange(series.values);
  const updated = rates.updated[to] || rates.updated[from] || rates.updatedAt;
  const isFav = favorites.some((f) => f.code === to);
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState('');
  const [err, setErr] = useState('');
  const rateText = (v, code) => fmt(v, code, { decimals: v >= 1000 ? 2 : v >= 10 ? 3 : 4 });

  const openEdit = () => { setVal(trimNum(rate, 6)); setErr(''); setEdit(true); };
  const save = () => {
    const n = parseFloat(val);
    if (!Number.isFinite(n) || !(n > 0)) { setErr('Enter a number greater than 0.'); return; }
    if (!setCrossRate(from, to, n)) { setErr('That rate could not be saved.'); return; }
    setEdit(false);
    toast('Rate updated', { type: 'success' });
  };
  const open = () => { setConvert({ from, to }); navigate('/'); };

  return (
    <>
      <PageHeader back title={`${from} to ${to}`} subtitle={`${getCurrency(from).name} to ${getCurrency(to).name}`} />
      <div className="stack stagger" style={{ '--gap': 'var(--sp-4)' }}>
        <section className="hero-card" style={stagger(0)} aria-label="Current rate">
          <div className="cluster between" style={{ flexWrap: 'nowrap' }}>
            <span className="flag-pair"><CurrencyFlag code={from} size={36} /><CurrencyFlag code={to} size={36} /></span>
            <span className="badge">
              {change >= 0 ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
              {change >= 0 ? '+' : ''}{change.toFixed(2)}%
            </span>
          </div>
          <p className="faint" style={{ marginTop: 'var(--sp-4)' }}>1 {from} =</p>
          <div className="rate-big-row">
            <AnimatedNumber className="display-num big-rate" value={rate} format={(v) => rateText(v, to)} />
            <span className="display-num" style={{ fontSize: 'var(--fs-lg)' }}>{to}</span>
          </div>
          <div className="spark-wrap"><Sparkline values={series.values} height={64} /></div>
          <p className="faint" style={{ fontSize: 'var(--fs-xs)', marginTop: 'var(--sp-2)' }}>
            {series.indicative ? 'Indicative trend. Real history builds up as you update rates.' : `Based on ${series.values.length} stored rate snapshots.`}
          </p>
        </section>

        <div className="cluster" style={stagger(1)}>
          <Button variant="primary" icon={ArrowLeftRight} onClick={open}>Convert</Button>
          <Button icon={Pencil} onClick={openEdit}>Edit rate</Button>
          <Button variant="ghost" onClick={() => navigate(`/rates/${to}/${from}`, { replace: true })}>Swap direction</Button>
          <Button variant="ghost" icon={Star} onClick={() => toggleFavorite(to)}>{isFav ? 'Unfavorite' : 'Favorite'} {to}</Button>
        </div>

        <section className="card" style={stagger(2)} aria-label="Rate information">
          <h2 className="card-title">Rate information</h2>
          <div className="kv"><span>Inverse</span><span>1 {to} = {rateText(inverse, from)} {from}</span></div>
          <div className="kv"><span>Last updated</span><span>{formatDateTime(updated)}</span></div>
          <div className="kv"><span>Source</span><span>{SOURCES[rates.source] || 'Local'}</span></div>
        </section>

        <section style={stagger(3)} aria-label="Quick conversions">
          <h2 className="card-title">Quick conversions</h2>
          <div className="list">
            {AMOUNTS.map((a) => (
              <div className="row" key={a}>
                <span className="grow muted">{fmt(a, from)} {from}</span>
                <span className="display-num">{fmt(convertValue(a, from, to), to)} {to}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal
        open={edit}
        onClose={() => setEdit(false)}
        title="Edit rate"
        footer={
          <div className="cluster confirm-actions">
            <Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>
            <Button variant="primary" onClick={save}>Save</Button>
          </div>
        }
      >
        <div className="field">
          <label className="label" htmlFor="rate-edit">1 {from} equals how many {to}?</label>
          <input id="rate-edit" className={'input' + (err ? ' invalid' : '')} type="text" inputMode="decimal" autoComplete="off" value={val} onChange={(e) => { setVal(sanitizeAmount(e.target.value)); setErr(''); }} />
          {err ? <p className="field-error" role="alert">{err}</p> : <p className="faint" style={{ fontSize: 'var(--fs-xs)' }}>Rates are stored against USD, so other pairs update consistently.</p>}
        </div>
      </Modal>
    </>
  );
}
