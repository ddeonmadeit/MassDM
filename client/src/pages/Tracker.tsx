import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { Creator } from '../types.ts';
import { Badge } from '../components/ui.tsx';

interface Overview {
  contacted: number;
  byEvent: Record<string, number>;
}

interface LogEntry {
  id: string;
  creator_id: string;
  platform: string;
  event: string;
  note: string | null;
  occurred_at: string;
}

const EVENTS = ['replied', 'interested', 'not_interested', 'bounced', 'unsubscribed'] as const;

export function Tracker() {
  const qc = useQueryClient();
  const overview = useQuery({ queryKey: ['trackerOverview'], queryFn: () => api.get<Overview>('/api/tracker/overview') });
  const creators = useQuery({ queryKey: ['creators', 'tracker'], queryFn: () => api.get<{ creators: Creator[] }>('/api/creators?limit=300') });
  const log = useQuery({ queryKey: ['trackerLog'], queryFn: () => api.get<{ events: LogEntry[] }>('/api/tracker/log') });

  const logEvent = useMutation({
    mutationFn: ({ id, event }: { id: string; event: string }) => api.post(`/api/tracker/${id}/event`, { event }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['creators'] });
      qc.invalidateQueries({ queryKey: ['trackerOverview'] });
      qc.invalidateQueries({ queryKey: ['trackerLog'] });
    },
  });

  const contacted = (creators.data?.creators ?? []).filter((c) => c.latest_status);

  return (
    <div>
      <h1 className="page-title">Contact Tracker</h1>
      <p className="page-sub">Who you've reached, and where each conversation stands.</p>

      <div className="card">
        <div className="grid-caps">
          <Stat label="Creators contacted" value={overview.data?.contacted ?? 0} />
          <Stat label="Replied" value={overview.data?.byEvent.replied ?? 0} />
          <Stat label="Interested" value={overview.data?.byEvent.interested ?? 0} />
          <Stat label="Unsubscribed" value={overview.data?.byEvent.unsubscribed ?? 0} />
        </div>
      </div>

      <div className="card">
        <h3>Conversations</h3>
        <table>
          <thead>
            <tr>
              <th>Creator</th>
              <th>Platform</th>
              <th>Status</th>
              <th>Log outcome</th>
            </tr>
          </thead>
          <tbody>
            {contacted.map((c) => (
              <tr key={c.id}>
                <td>{c.display_name ?? c.handle}</td>
                <td>{c.platform}</td>
                <td>
                  <Badge value={c.latest_status} />
                </td>
                <td>
                  <select
                    style={{ width: 'auto' }}
                    defaultValue=""
                    onChange={(e) => e.target.value && logEvent.mutate({ id: c.id, event: e.target.value })}
                  >
                    <option value="">Set…</option>
                    {EVENTS.map((ev) => (
                      <option key={ev} value={ev}>
                        {ev.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
            {contacted.length === 0 && (
              <tr>
                <td colSpan={4} className="muted small">
                  No outreach logged yet. Once you send (or mark sent), creators appear here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Recent activity</h3>
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Event</th>
              <th>Platform</th>
            </tr>
          </thead>
          <tbody>
            {(log.data?.events ?? []).slice(0, 50).map((e) => (
              <tr key={e.id}>
                <td className="small">{e.occurred_at.slice(0, 16).replace('T', ' ')}</td>
                <td>
                  <Badge value={e.event} />
                </td>
                <td>{e.platform}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="small muted">{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{value}</div>
    </div>
  );
}
