import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { SystemStatus } from '../types.ts';
import { Banner } from '../components/ui.tsx';

export function Settings() {
  const status = useQuery({ queryKey: ['status'], queryFn: () => api.get<SystemStatus>('/api/status') });
  const s = status.data;

  return (
    <div>
      <h1 className="page-title">Settings & Setup</h1>
      <p className="page-sub">
        Integrations are configured via <span className="mono">server/.env</span>. The app runs without
        them, but discovery and email sending stay off until their keys are present.
      </p>

      <div className="card">
        <h3>Integration status</h3>
        <table>
          <tbody>
            <tr>
              <td>YouTube discovery</td>
              <td>
                <span className={`badge ${s?.youtube.enabled ? 'green' : 'gray'}`}>
                  {s?.youtube.enabled ? 'enabled' : 'disabled'}
                </span>
              </td>
              <td className="small mono">YOUTUBE_API_KEY</td>
            </tr>
            <tr>
              <td>Email sending (Resend)</td>
              <td>
                <span className={`badge ${s?.resend.enabled ? 'green' : 'gray'}`}>
                  {s?.resend.enabled ? 'enabled' : 'disabled'}
                </span>
              </td>
              <td className="small mono">RESEND_API_KEY, FROM_EMAIL</td>
            </tr>
            <tr>
              <td>Sender address</td>
              <td>{s?.resend.fromEmail ?? <span className="muted">not set</span>}</td>
              <td className="small mono">FROM_EMAIL</td>
            </tr>
            <tr>
              <td>Postal address (CAN-SPAM)</td>
              <td>
                <span className={`badge ${s?.resend.hasPostalAddress ? 'green' : 'amber'}`}>
                  {s?.resend.hasPostalAddress ? 'set' : 'missing'}
                </span>
              </td>
              <td className="small mono">SENDER_POSTAL_ADDRESS</td>
            </tr>
          </tbody>
        </table>
        {s && !s.resend.hasPostalAddress && (
          <Banner tone="amber">
            A physical postal address is legally required in commercial email (CAN-SPAM). Set{' '}
            <span className="mono">SENDER_POSTAL_ADDRESS</span> before sending.
          </Banner>
        )}
      </div>

      <div className="card">
        <h3>One-time setup</h3>
        <ol className="small" style={{ lineHeight: 1.7 }}>
          <li>
            Copy <span className="mono">.env.example</span> to <span className="mono">server/.env</span>.
          </li>
          <li>
            <strong>YouTube:</strong> create a free API key in Google Cloud Console, enable “YouTube Data
            API v3”, paste it into <span className="mono">YOUTUBE_API_KEY</span>.
          </li>
          <li>
            <strong>Resend:</strong> create an API key and verify your sending domain (SPF/DKIM). Set{' '}
            <span className="mono">RESEND_API_KEY</span>, <span className="mono">FROM_EMAIL</span> (on the
            verified domain), and <span className="mono">SENDER_POSTAL_ADDRESS</span>.
          </li>
          <li>Restart the server.</li>
        </ol>
      </div>

      <div className="card">
        <h3>How sending works</h3>
        <p className="small" style={{ lineHeight: 1.6 }}>
          Every message waits for your approval. Approved <strong>emails</strong> (YouTube outreach) send
          automatically through Resend at a jittered, capped pace, each with a physical address and a
          working one-click unsubscribe. Approved <strong>Instagram/TikTok DMs</strong> are never sent by
          the app — you copy and send them in the native app, then mark them sent, which counts against
          that platform's daily cap to keep your pace safe.
        </p>
      </div>
    </div>
  );
}
