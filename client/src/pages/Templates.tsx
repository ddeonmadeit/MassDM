import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { Creator, Template } from '../types.ts';
import { Banner } from '../components/ui.tsx';

const TOKENS = ['{creator_name}', '{platform}', '{niche}', '{recent_video}'];

const STARTER_BODY = `Hi {creator_name},

I really like your {niche} content on {platform}. I run an AI lead-scraping tool that helps creators like you monetize your audience, and I'd love to explore a partnership.

Would you be open to a quick chat?

Thanks!`;

export function Templates() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Template | null>(null);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('');
  const [subject, setSubject] = useState('Partnership idea for {creator_name}');
  const [body, setBody] = useState(STARTER_BODY);
  const [error, setError] = useState<string | null>(null);

  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api.get<{ templates: Template[] }>('/api/templates') });

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setPlatform(editing.platform ?? '');
      setSubject(editing.subject ?? '');
      setBody(editing.body);
    }
  }, [editing]);

  const reset = () => {
    setEditing(null);
    setName('');
    setPlatform('');
    setSubject('Partnership idea for {creator_name}');
    setBody(STARTER_BODY);
    setError(null);
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = { name, platform: platform || null, subject: subject || null, body };
      return editing ? api.put(`/api/templates/${editing.id}`, payload) : api.post('/api/templates', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['templates'] });
      reset();
    },
    onError: (e: Error) => setError(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/api/templates/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });

  return (
    <div>
      <h1 className="page-title">Message Composer</h1>
      <p className="page-sub">
        Write and save your partnership pitch. Use personalization tokens — they're filled per creator when
        you generate a campaign.
      </p>

      <div className="card">
        <h3>{editing ? 'Edit template' : 'New template'}</h3>
        {error && <Banner tone="red">{error}</Banner>}
        <div className="field">
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="AI tool — YouTube pitch" />
        </div>
        <div className="row">
          <div className="field grow">
            <label>Platform (optional)</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
              <option value="">Any</option>
              <option value="youtube">YouTube (email)</option>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
            </select>
          </div>
          <div className="field grow">
            <label>Subject (email only)</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Body</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} />
        </div>
        <div className="row">
          <span className="small muted">Tokens:</span>
          {TOKENS.map((t) => (
            <button key={t} className="sm" onClick={() => setBody((b) => `${b}${t}`)}>
              {t}
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: '0.9rem' }}>
          <button className="primary" disabled={!name || !body || save.isPending} onClick={() => save.mutate()}>
            {editing ? 'Save changes' : 'Create template'}
          </button>
          {editing && <button onClick={reset}>Cancel</button>}
        </div>
      </div>

      <Preview templates={templates.data?.templates ?? []} />

      <div className="card">
        <h3>Saved templates</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Platform</th>
              <th>Tokens</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(templates.data?.templates ?? []).map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.platform ?? 'any'}</td>
                <td className="small mono">{(JSON.parse(t.required_tokens) as string[]).join(', ') || '—'}</td>
                <td className="right">
                  <button className="sm" onClick={() => setEditing(t)}>
                    Edit
                  </button>{' '}
                  <button className="sm danger" onClick={() => remove.mutate(t.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {(templates.data?.templates ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="muted small">
                  No templates yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Preview({ templates }: { templates: Template[] }) {
  const [templateId, setTemplateId] = useState('');
  const [creatorId, setCreatorId] = useState('');

  const creators = useQuery({ queryKey: ['creators', 'preview'], queryFn: () => api.get<{ creators: Creator[] }>('/api/creators?limit=200') });

  const preview = useMutation({
    mutationFn: () => api.post<{ subject: string | null; body: string; missing: string[] }>('/api/composer/preview', { templateId, creatorId }),
  });

  return (
    <div className="card">
      <h3>Preview personalization</h3>
      <div className="row">
        <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="grow">
          <option value="">Choose template…</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select value={creatorId} onChange={(e) => setCreatorId(e.target.value)} className="grow">
          <option value="">Choose creator…</option>
          {(creators.data?.creators ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.display_name ?? c.handle} ({c.platform})
            </option>
          ))}
        </select>
        <button disabled={!templateId || !creatorId || preview.isPending} onClick={() => preview.mutate()}>
          Preview
        </button>
      </div>
      {preview.data && (
        <div style={{ marginTop: '0.9rem' }}>
          {preview.data.missing.length > 0 && (
            <Banner tone="amber">
              Missing values for: {preview.data.missing.map((t) => `{${t}}`).join(', ')}. Messages with
              missing tokens are skipped at generation so nothing half-personalized goes out.
            </Banner>
          )}
          {preview.data.subject && (
            <p>
              <strong>Subject:</strong> {preview.data.subject}
            </p>
          )}
          <div className="pre">{preview.data.body}</div>
        </div>
      )}
    </div>
  );
}
