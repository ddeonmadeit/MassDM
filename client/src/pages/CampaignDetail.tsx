import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { Campaign, Message } from '../types.ts';
import { Badge } from '../components/ui.tsx';
import { QueueTable } from '../components/QueueTable.tsx';

export function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ['campaign', id],
    queryFn: () => api.get<{ campaign: Campaign; messages: Message[] }>(`/api/campaigns/${id}`),
    enabled: !!id,
  });

  const approveAll = useMutation({
    mutationFn: () => api.post<{ approved: number }>(`/api/campaigns/${id}/approve-all`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['campaign', id] });
      qc.invalidateQueries({ queryKey: ['queue'] });
    },
  });

  if (!detail.data) return <p className="muted">Loading…</p>;
  const { campaign, messages } = detail.data;
  const pending = messages.filter((m) => m.status === 'pending_approval').length;

  return (
    <div>
      <p className="small">
        <Link to="/campaigns">← Campaigns</Link>
      </p>
      <h1 className="page-title">{campaign.name}</h1>
      <p className="page-sub">
        Platform: {campaign.platform} · Status: <Badge value={campaign.status} /> · {messages.length} message(s)
      </p>

      <div className="card">
        <div className="row">
          <h3 className="grow" style={{ margin: 0 }}>
            Messages
          </h3>
          {pending > 0 && (
            <button className="primary" disabled={approveAll.isPending} onClick={() => approveAll.mutate()}>
              Approve all {pending} pending
            </button>
          )}
        </div>
        <p className="small muted" style={{ margin: '0.5rem 0 1rem' }}>
          {campaign.platform === 'youtube'
            ? 'Approved emails send automatically at a safe pace via Resend.'
            : 'Approved DMs appear here with a copy button — send them yourself in the app, then mark sent.'}
        </p>
        <QueueTable messages={messages} />
      </div>
    </div>
  );
}
