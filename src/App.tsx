import type { ReactElement } from 'react';
import { useRoute, go } from './ui/router';
import Home from './ui/screens/Home';
import LeadsList from './ui/screens/LeadsList';
import LeadEdit from './ui/screens/LeadEdit';
import LeadDetail from './ui/screens/LeadDetail';
import Duplicates from './ui/screens/Duplicates';
import ExportScreen from './ui/screens/ExportScreen';
import SettingsScreen from './ui/screens/SettingsScreen';
import CardsGallery from './ui/screens/CardsGallery';
import Camera from './ui/screens/Camera';
import Review from './ui/screens/Review';
import CodeMaker from './ui/screens/CodeMaker';
import Team from './ui/screens/Team';

const TABS = [
  { key: 'home', label: 'Capture', icon: '＋' },
  { key: 'leads', label: 'Leads', icon: '☰' },
  { key: 'cards', label: 'Cards', icon: '▭' },
  { key: 'more', label: 'More', icon: '⋯' }
];

export default function App() {
  const [screen, a, b] = useRoute();
  let view: ReactElement;
  switch (screen) {
    case 'leads': view = <LeadsList />; break;
    // v0.1: case 'new': view = <LeadEdit />; break;
    case 'new': view = <LeadEdit draftId={a === 'draft' ? b : undefined} />; break;
    case 'camera': view = <Camera initialMode={a} />; break;
    case 'review': view = <Review />; break;
    case 'codes': view = <CodeMaker />; break;
    case 'edit': view = <LeadEdit leadId={a} />; break;
    case 'lead': view = <LeadDetail leadId={a} tab={b} />; break;
    case 'cards': view = <CardsGallery />; break;
    case 'duplicates': view = <Duplicates />; break;
    case 'export': view = <ExportScreen />; break;
    case 'settings': view = <SettingsScreen />; break;
    case 'team': view = <Team />; break;
    case 'more': view = <More />; break;
    default: view = <Home />;
  }
  // v0.1: const active = ['leads', 'lead', 'edit', 'new'].includes(screen) ? 'leads' : ['duplicates', 'export', 'settings', 'more'].includes(screen) ? 'more' : screen === 'cards' ? 'cards' : 'home';
  if (screen === 'camera') return <div className="app">{view}</div>;
  // v0.2: const active = ['leads', 'lead', 'edit', 'new'].includes(screen) ? 'leads' : ['duplicates', 'export', 'settings', 'more'].includes(screen) ? 'more' : screen === 'cards' ? 'cards' : 'home';
  // v0.5: const active = ['leads', 'lead', 'edit', 'new'].includes(screen) ? 'leads' : ['duplicates', 'export', 'settings', 'more', 'codes', 'review'].includes(screen) ? 'more' : screen === 'cards' ? 'cards' : 'home';
  const active = ['leads', 'lead', 'edit', 'new'].includes(screen) ? 'leads' : ['duplicates', 'export', 'settings', 'more', 'codes', 'review', 'team'].includes(screen) ? 'more' : screen === 'cards' ? 'cards' : 'home';
  return (
    <div className="app">
      <main className="content">{view}</main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.key} className={active === t.key ? 'on' : ''} onClick={() => go(t.key)}>
            <span className="ti">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function More() {
  return (
    <div className="screen">
      <h1>More</h1>
      <div className="list">
        <button className="row" onClick={() => go('export')}>Export (CSV, Excel, ZIP)</button>
        <button className="row" onClick={() => go('duplicates')}>Duplicates</button>
        <button className="row" onClick={() => go('codes')}>QR &amp; barcode maker</button>
        <button className="row" onClick={() => go('review')}>Scans to review</button>
        <button className="row" onClick={() => go('team')}>Team and backup (work together offline)</button>
        <button className="row" onClick={() => go('settings')}>Settings</button>
      </div>
    </div>
  );
}
