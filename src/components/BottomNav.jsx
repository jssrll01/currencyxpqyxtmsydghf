import { NavLink, useLocation } from 'react-router-dom';
import { ArrowLeftRight, History, Settings, Star, TrendingUp } from 'lucide-react';
import { haptic } from '../lib/haptics.js';

const ITEMS = [
  { to: '/', label: 'Convert', icon: ArrowLeftRight, end: true },
  { to: '/rates', label: 'Rates', icon: TrendingUp },
  { to: '/favorites', label: 'Favorites', icon: Star },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export default function BottomNav() {
  const { pathname } = useLocation();
  const active = ITEMS.findIndex((i) => (i.end ? pathname === '/' : pathname.startsWith(i.to)));
  return (
    <nav className="bottom-nav" aria-label="Primary">
      <div className="nav-inner" style={{ '--n': ITEMS.length, '--i': Math.max(active, 0) }}>
        {active >= 0 && <span className="nav-indicator" />}
        {ITEMS.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')} onClick={() => haptic()}>
            <it.icon size={22} aria-hidden="true" />
            <span>{it.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
