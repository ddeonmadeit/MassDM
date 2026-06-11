import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { Campaign, Template } from '../types.ts';
import { Badge, Banner } from '../components/ui.tsx';

export function Campaigns() {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('youtube');
  const [templateId, setTemplateId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const campaigns = useQuery({ queryKey: ['campaigns'], queryFn: () => api.get<{ campaigns: Campaign[] }>('/api/campaigns') });
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api.get<{ templates: Template[] }>('/api/templates') });

  const create = useMutation({
    mutationFn: () => api.post('/api/campaigns', { name, platform, template_id: templateId }),
    onSuccess: () => {
      setName('');
      setTemplateId('');
      setError(null);
      qc.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <div>
      <h1 className="page-title">Campaigns</h1>
      <p className="page-sub">
        A campaign pairs a template with a platform. Add creators to it from Discovery, then review and
        approve each message in the Send Queue.
      </p>

      <div className="card">
        <h3>New campaign</h3>
        {error && <Banner tone="red">{error}</Banner>}
        <div className="row">
          <input className="grow" placeholder="Campaign name" value={name} onChange={(e) => setName(e.target.value)} />
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} style={{ width: 'auto' }}>
            <option value="youtube">YouTube (email)</option>
            <option value="instagram">Instagram (manual)</option>
            <option value="tiktok">TikTok (manual)</option>
          </select>
          <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} style={{ width: 'auto' }}>
            <option value="">Template…</option>
            {(templates.data?.templates ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button className="primary" disabled={!name || !templateId || create.isPending} onClick={() => create.mutate()}>
            Create
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Your campaigns</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Platform</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(campaigns.data?.campaigns ?? []).map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/campaigns/${c.id}`}>{c.name}</Link>
                </td>
                <td>{c.platform}</td>
                <td>
                  <Badge value={c.status} />
                </td>
                <td className="right">
                  <Link to={`/campaigns/${c.id}`}>Open →</Link>
                </td>
              </tr>
            ))}
            {(campaigns.data?.campaigns ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="muted small">
                  No campaigns yet. Create one, then add creators from Discovery.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
