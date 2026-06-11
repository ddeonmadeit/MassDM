import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { Message } from '../types.ts';
import { Badge } from './ui.tsx';

function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

export function QueueTable({ messages }: { messages: Message[] }) {
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['queue'] });
    qc.invalidateQueries({ queryKey: ['caps'] });
    qc.invalidateQueries({ queryKey: ['campaign'] });
  };

  const approve = useMutation({ mutationFn: (id: string) => api.post(`/api/queue/${id}/approve`), onSuccess: invalidate });
  const reject = useMutation({ mutationFn: (id: string) => api.post(`/api/queue/${id}/reject`), onSuccess: invalidate });
  const markSent = useMutation({
    mutationFn: (id: string) => api.post(`/api/queue/${id}/mark-sent`),
    onSuccess: invalidate,
    onError: (e: Error) => setErr(e.message),
  });

  if (messages.length === 0) return <p className="muted small">No messages here.</p>;

  return (
    <div>
      {err && <div className="banner red">{err}</div>}
      <table>
        <thead>
          <tr>
            <th>Creator</th>
            <th>Channel</th>
            <th>Message</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {messages.map((m) => (
            <tr key={m.id}>
              <td>
                {m.creator_name ?? m.creator_handle ?? m.creator_id}
                {m.to_email && <div className="small mono">{m.to_email}</div>}
              </td>
              <td>{m.channel === 'email' ? 'Email' : 'Manual DM'}</td>
              <td style={{ maxWidth: 360 }}>
                {m.rendered_subject && (
                  <div className="small">
                    <strong>{m.rendered_subject}</strong>
                  </div>
                )}
                <div className="pre small" style={{ maxHeight: 120, overflow: 'auto' }}>
                  {m.rendered_body}
                </div>
                {m.error && <div className="small" style={{ color: 'var(--red)' }}>{m.error}</div>}
              </td>
              <td>
                <Badge value={m.status} />
              </td>
              <td className="right">
                {m.status === 'pending_approval' && (
                  <>
                    <button className="sm primary" disabled={approve.isPending} onClick={() => approve.mutate(m.id)}>
                      Approve
                    </button>{' '}
                    <button className="sm danger" onClick={() => reject.mutate(m.id)}>
                      Reject
                    </button>
                  </>
                )}
                {m.status === 'approved' && m.channel === 'email' && (
                  <span className="small muted">queued — sending automatically</span>
                )}
                {m.status === 'approved' && m.channel === 'manual_dm' && (
                  <>
                    <button className="sm" onClick={() => copy(m.rendered_body)}>
                      Copy
                    </button>{' '}
                    <button className="sm primary" disabled={markSent.isPending} onClick={() => markSent.mutate(m.id)}>
                      Mark sent
                    </button>
                  </>
                )}
                {(m.status === 'sent' || m.status === 'marked_sent_manual') && (
                  <span className="small muted">{m.sent_at?.slice(0, 16).replace('T', ' ')}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
