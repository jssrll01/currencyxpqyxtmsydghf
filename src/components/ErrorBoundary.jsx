import { Component } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';
import { clearAll } from '../lib/storage.js';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    try { console.error('[sys4]', error, info); } catch (e) { /* ignore */ }
  }
  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }
  reload = () => { window.location.reload(); };
  reset = () => { clearAll(); window.location.reload(); };
  retry = () => { this.setState({ error: null }); };
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fatal" role="alert">
        <div className="fatal-card">
          <div className="fatal-icon"><AlertTriangle size={30} aria-hidden="true" /></div>
          <h1 style={{ fontSize: '1.5rem' }}>Something went wrong</h1>
          <p className="muted">The app hit an unexpected error. Your data is safe. Try again, reload, or reset local data if the problem keeps coming back.</p>
          <div className="cluster" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={this.retry}><RefreshCw size={18} aria-hidden="true" />Try again</button>
            <button type="button" className="btn btn-secondary" onClick={this.reload}>Reload</button>
            <button type="button" className="btn btn-danger" onClick={this.reset}><Trash2 size={18} aria-hidden="true" />Reset data</button>
          </div>
        </div>
      </div>
    );
  }
}
