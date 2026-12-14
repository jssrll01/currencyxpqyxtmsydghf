import { useEffect, useRef, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import Button from './Button.jsx';
import { useToast } from './Toast.jsx';
import { useApp } from '../store/AppContext.jsx';
import { dismissInstall, initPwa, isInstallDismissed, usePwa } from '../lib/pwa.js';

initPwa();

export default function PwaLayer() {
  const { online, settings } = useApp();
  const toast = useToast();
  const pwa = usePwa();
  const [hidden, setHidden] = useState(() => isInstallDismissed());
  const prev = useRef(online);

  useEffect(() => {
    if (pwa.updateReady) toast('A new version is ready.', { type: 'info', duration: 0, action: { label: 'Update', onClick: pwa.applyUpdate } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pwa.updateReady]);

  useEffect(() => {
    if (prev.current === online) return;
    prev.current = online;
    toast(online ? 'Back online' : 'You are offline. Converting with saved rates.', { type: online ? 'success' : 'info' });
  }, [online, toast]);

  const ready = settings.onboarded && !hidden && !pwa.installed;
  const showInstall = ready && pwa.canInstall;
  const showIOS = ready && pwa.ios && !pwa.canInstall;
  const close = () => { dismissInstall(); setHidden(true); };
  const install = async () => {
    const r = await pwa.promptInstall();
    if (r === 'accepted') toast('Installing \u20ACurrency', { type: 'success' });
    else close();
  };

  return (
    <div className="pwa-top">
      {!online ? (
        <div className="offline-bar" role="status"><WifiOff size={14} aria-hidden="true" />Offline. Using locally stored rates.</div>
      ) : null}
      {showInstall ? (
        <div className="pwa-banner" role="region" aria-label="Install app">
          <span className="pwa-ic"><Download size={20} aria-hidden="true" /></span>
          <p className="grow">Install {'\u20AC'}urrency for faster access and full offline use.</p>
          <Button variant="primary" size="sm" onClick={install}>Install</Button>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Dismiss install prompt" onClick={close}><X size={18} aria-hidden="true" /></button>
        </div>
      ) : null}
      {showIOS ? (
        <div className="pwa-banner" role="region" aria-label="Install app">
          <span className="pwa-ic"><Share size={20} aria-hidden="true" /></span>
          <p className="grow">To install, tap Share, then Add to Home Screen.</p>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Dismiss install tip" onClick={close}><X size={18} aria-hidden="true" /></button>
        </div>
      ) : null}
    </div>
  );
}
