import { NavLink, Route, Routes } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from './api/client.ts';
import type { SystemStatus } from './types.ts';
import { Discovery } from './pages/Discovery.tsx';
import { Templates } from './pages/Templates.tsx';
import { Campaigns } from './pages/Campaigns.tsx';
import { CampaignDetail } from './pages/CampaignDetail.tsx';
import { Queue } from './pages/Queue.tsx';
import { Tracker } from './pages/Tracker.tsx';
import { PlatformNotes } from './pages/PlatformNotes.tsx';
import { Settings } from './pages/Settings.tsx';

const NAV = [
  { to: '/', label: 'Discovery', end: true },
  { to: '/templates', label: 'Message Composer' },
  { to: '/campaigns', label: 'Campaigns' },
  { to: '/queue', label: 'Send Queue' },
  { to: '/tracker', label: 'Contact Tracker' },
  { to: '/platforms', label: 'Platform Notes' },
  { to: '/settings', label: 'Settings' },
];

export function App() {
  const status = useQuery({ queryKey: ['status'], queryFn: () => api.get<SystemStatus>('/api/status') });

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          Outreach CRM
          <small>compliant creator outreach</small>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        {status.data && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="small muted" style={{ marginBottom: '0.4rem' }}>
              Integrations
            </div>
            <div className="small">
              <span className={`badge ${status.data.youtube.enabled ? 'green' : 'gray'}`}>
                YouTube {status.data.youtube.enabled ? 'on' : 'off'}
              </span>
            </div>
            <div className="small" style={{ marginTop: '0.3rem' }}>
              <span className={`badge ${status.data.resend.enabled ? 'green' : 'gray'}`}>
                Resend {status.data.resend.enabled ? 'on' : 'off'}
              </span>
            </div>
          </div>
        )}
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Discovery />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/campaigns" element={<Campaigns />} />
          <Route path="/campaigns/:id" element={<CampaignDetail />} />
          <Route path="/queue" element={<Queue />} />
          <Route path="/tracker" element={<Tracker />} />
          <Route path="/platforms" element={<PlatformNotes />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}
