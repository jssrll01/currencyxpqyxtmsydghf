import { useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import './styles/pages.css';
import './styles/pages-more.css';
import './styles/extra.css';
import BottomNav from './components/BottomNav.jsx';
import PwaLayer from './components/PwaLayer.jsx';
import Onboarding from './components/Onboarding.jsx';
import Convert from './pages/Convert.jsx';
import Rates from './pages/Rates.jsx';
import RateDetail from './pages/RateDetail.jsx';
import Favorites from './pages/Favorites.jsx';
import History from './pages/History.jsx';
import Settings from './pages/Settings.jsx';
import DataManagement from './pages/DataManagement.jsx';
import About from './pages/About.jsx';
import NotFound from './pages/NotFound.jsx';
import { useApp } from './store/AppContext.jsx';

const TABS = ['/', '/rates', '/favorites', '/history', '/settings'];

function useShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    const h = (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const m = /^Digit([1-5])$/.exec(e.code || '');
      if (m) { e.preventDefault(); navigate(TABS[Number(m[1]) - 1]); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [navigate]);
}

export default function App() {
  const location = useLocation();
  const { settings } = useApp();
  useShortcuts();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <div className="app-shell">
      <main className="page page-enter" key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<Convert />} />
          <Route path="/rates" element={<Rates />} />
          <Route path="/rates/:from/:to" element={<RateDetail />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/data" element={<DataManagement />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <BottomNav />
      <PwaLayer />
      {!settings.onboarded ? <Onboarding /> : null}
    </div>
  );
}
