import { Wifi, WifiOff } from 'lucide-react';
import { useApp } from '../store/AppContext.jsx';

export default function OnlineBadge() {
  const { online } = useApp();
  return (
    <span className={'badge ' + (online ? 'badge-ok' : 'badge-warn')} role="status">
      {online ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
      {online ? 'Online' : 'Offline'}
    </span>
  );
}
