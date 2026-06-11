import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { CapStatus, Message } from '../types.ts';
import { Banner } from '../components/ui.tsx';
import { QueueTable } from '../components/QueueTable.tsx';

export function Queue() {
  const [status, setStatus] = useState('pending_approval');

  const caps = useQuery({ queryKey: ['caps'], queryFn: () => api.get<{ caps: CapStatus[] }>('/api/queue/caps'), refetchInterval: 15000 });
  const queue = useQuery({
    queryKey: ['queue', status],
    queryFn: () => api.get<{ messages: Message[] }>(`/api/queue${status ? `?status=${status}` : ''}`),
    refetchInterval: 15000,
  });

  return (
    <div>
      <h1 className="page-title">Send Queue</h1>
      <p className="page-sub">
        Review and approve every message before it goes out. Approved emails send automatically at a safe
        pace; approved Instagram/TikTok DMs you send yourself and mark sent.
      </p>

      <Banner tone="blue">
        Nothing sends without your approval. Daily caps below pace your outreach to stay human-like and
        protect your accounts and sender reputation.
      </Banner>

      <div className="card">
        <h3>Today's sending caps</h3>
        <div className="grid-caps">
          {(caps.data?.caps ?? []).map((c) => (
            <div key={c.platform}>
              <div className="small muted" style={{ textTransform: 'capitalize' }}>
                {c.platform}
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>
                {c.sent}
                <span className="muted" style={{ fontSize: '0.9rem', fontWeight: 400 }}>
                  {' '}
                  / {c.cap}
                </span>
              </div>
              <div className="small">
                {c.allowed ? (
                  <span className="badge green">{c.remaining} left</span>
                ) : (
                  <span className="badge amber">cap reached</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="row" style={{ marginBottom: '0.75rem' }}>
          <h3 className="grow" style={{ margin: 0 }}>
            Messages
          </h3>
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 'auto' }}>
            <option value="pending_approval">Pending approval</option>
            <option value="approved">Approved</option>
            <option value="sent">Sent</option>
            <option value="marked_sent_manual">Sent (manual)</option>
            <option value="failed">Failed</option>
            <option value="skipped">Skipped</option>
            <option value="">All</option>
          </select>
        </div>
        <QueueTable messages={queue.data?.messages ?? []} />
      </div>
    </div>
  );
}
