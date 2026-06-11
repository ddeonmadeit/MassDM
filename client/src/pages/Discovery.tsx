import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { Campaign, Creator } from '../types.ts';
import { Badge, Banner, Tags, fmtNumber } from '../components/ui.tsx';

interface DiscoveryStatus {
  enabled: boolean;
  quota: { used: number; dailyQuota: number; remaining: number; searchesRemaining: number } | null;
}

export function Discovery() {
  const qc = useQueryClient();
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('');
  const [band, setBand] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const status = useQuery({ queryKey: ['discoveryStatus'], queryFn: () => api.get<DiscoveryStatus>('/api/discovery/status') });
  const campaigns = useQuery({ queryKey: ['campaigns'], queryFn: () => api.get<{ campaigns: Campaign[] }>('/api/campaigns') });

  const creators = useQuery({
    queryKey: ['creators', platform, band],
    queryFn: () => {
      const p = new URLSearchParams();
      if (platform) p.set('platform', platform);
      if (band) p.set('band', band);
      p.set('limit', '200');
      return api.get<{ creators: Creator[] }>(`/api/creators?${p.toString()}`);
    },
  });

  const search = useMutation({
    mutationFn: () => api.get<{ count: number; creators: Creator[] }>(`/api/discovery/search?q=${encodeURIComponent(query)}`),
    onSuccess: (data) => {
      setNote(`Found ${data.count} channel(s). Saved to your creator list.`);
      qc.invalidateQueries({ queryKey: ['creators'] });
      qc.invalidateQueries({ queryKey: ['discoveryStatus'] });
    },
    onError: (e: Error) => setNote(e.message),
  });

  const findEmail = useMutation({
    mutationFn: (id: string) => api.post(`/api/email-finder/resolve/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['creators'] }),
  });

  const findEmailsBatch = useMutation({
    mutationFn: (ids: string[]) => api.post<{ found: number; total: number }>('/api/email-finder/resolve-batch', { creatorIds: ids }),
    onSuccess: (r) => {
      setNote(`Email finder: ${r.found}/${r.total} had a public email.`);
      qc.invalidateQueries({ queryKey: ['creators'] });
    },
  });

  const generate = useMutation({
    mutationFn: (campaignId: string) =>
      api.post<{ queued: number; skipped: number }>(`/api/campaigns/${campaignId}/generate`, {
        creatorIds: [...selected],
      }),
    onSuccess: (r) => {
      setNote(`Queued ${r.queued} message(s), skipped ${r.skipped}. Review them in the Send Queue.`);
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ['queue'] });
    },
    onError: (e: Error) => setNote(e.message),
  });

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const rows = creators.data?.creators ?? [];

  return (
    <div>
      <h1 className="page-title">Creator Discovery</h1>
      <p className="page-sub">
        Find medium-to-large creators in your niches. YouTube uses the official Data API; Instagram and
        TikTok have no discovery API, so add those by hand.
      </p>

      {note && <Banner tone="blue">{note}</Banner>}

      <div className="card">
        <h3>Search YouTube</h3>
        {!status.data?.enabled && (
          <Banner tone="amber">
            YouTube discovery is off. Add <span className="mono">YOUTUBE_API_KEY</span> to{' '}
            <span className="mono">server/.env</span> to enable it (see Settings).
          </Banner>
        )}
        <div className="row">
          <input
            className="grow"
            placeholder="e.g. AI sales tools, entrepreneurship, lead generation"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && query && search.mutate()}
          />
          <button
            className="primary"
            disabled={!status.data?.enabled || !query || search.isPending}
            onClick={() => search.mutate()}
          >
            {search.isPending ? 'Searching…' : 'Search'}
          </button>
        </div>
        {status.data?.quota && (
          <p className="small muted" style={{ marginTop: '0.6rem' }}>
            YouTube quota today: {status.data.quota.used}/{status.data.quota.dailyQuota} units used ·{' '}
            ~{status.data.quota.searchesRemaining} searches left (resets midnight Pacific). Results are
            cached so re-browsing costs nothing.
          </p>
        )}
      </div>

      <ManualAdd onAdded={() => qc.invalidateQueries({ queryKey: ['creators'] })} />

      <div className="card">
        <div className="row" style={{ marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0 }} className="grow">
            Creators ({rows.length})
          </h3>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} style={{ width: 'auto' }}>
            <option value="">All platforms</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
          </select>
          <select value={band} onChange={(e) => setBand(e.target.value)} style={{ width: 'auto' }}>
            <option value="">All sizes</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
            <option value="small">Small</option>
          </select>
        </div>

        {selected.size > 0 && (
          <div className="row" style={{ marginBottom: '0.75rem' }}>
            <span className="small">{selected.size} selected</span>
            <button className="sm" disabled={findEmailsBatch.isPending} onClick={() => findEmailsBatch.mutate([...selected])}>
              {findEmailsBatch.isPending ? 'Finding emails…' : 'Find emails'}
            </button>
            <select
              className="sm"
              style={{ width: 'auto' }}
              defaultValue=""
              onChange={(e) => e.target.value && generate.mutate(e.target.value)}
            >
              <option value="">Add to campaign…</option>
              {(campaigns.data?.campaigns ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.platform})
                </option>
              ))}
            </select>
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th></th>
              <th>Creator</th>
              <th>Platform</th>
              <th>Subs</th>
              <th>Niche</th>
              <th>Email</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <input
                    className="checkbox"
                    type="checkbox"
                    checked={selected.has(c.id)}
                    onChange={() => toggle(c.id)}
                  />
                </td>
                <td>
                  {c.profile_url ? (
                    <a href={c.profile_url} target="_blank" rel="noreferrer">
                      {c.display_name ?? c.handle}
                    </a>
                  ) : (
                    c.display_name ?? c.handle
                  )}
                  {c.is_eu === 1 && <span className="badge gray" style={{ marginLeft: 6 }}>EU</span>}
                </td>
                <td>{c.platform}</td>
                <td>{fmtNumber(c.subscriber_count)}</td>
                <td>
                  <Tags json={c.niche_tags} />
                </td>
                <td>
                  {c.business_email ? (
                    <span className="mono">{c.business_email}</span>
                  ) : (
                    <Badge value={c.email_status === 'not_found' ? 'not_found' : undefined} />
                  )}
                </td>
                <td>
                  <Badge value={c.latest_status} />
                </td>
                <td className="right">
                  <button
                    className="sm"
                    disabled={findEmail.isPending}
                    onClick={() => findEmail.mutate(c.id)}
                  >
                    Find email
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="muted small">
                  No creators yet. Search YouTube or add one manually.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ManualAdd({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState('instagram');
  const [handle, setHandle] = useState('');
  const [website, setWebsite] = useState('');
  const [niche, setNiche] = useState('');

  const add = useMutation({
    mutationFn: () =>
      api.post('/api/creators', {
        platform,
        handle,
        website_url: website || undefined,
        niche_tags: niche ? niche.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      }),
    onSuccess: () => {
      setHandle('');
      setWebsite('');
      setNiche('');
      onAdded();
    },
  });

  return (
    <div className="card">
      <div className="row">
        <h3 className="grow" style={{ margin: 0 }}>
          Add a creator manually
        </h3>
        <button className="sm" onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide' : 'Add creator'}
        </button>
      </div>
      {open && (
        <div style={{ marginTop: '0.9rem' }}>
          <div className="row">
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} style={{ width: 'auto' }}>
              <option value="instagram">Instagram</option>
              <option value="tiktok">TikTok</option>
              <option value="youtube">YouTube</option>
            </select>
            <input className="grow" placeholder="@handle" value={handle} onChange={(e) => setHandle(e.target.value)} />
          </div>
          <div className="row" style={{ marginTop: '0.6rem' }}>
            <input className="grow" placeholder="website (optional)" value={website} onChange={(e) => setWebsite(e.target.value)} />
            <input className="grow" placeholder="niche tags, comma separated" value={niche} onChange={(e) => setNiche(e.target.value)} />
            <button className="primary" disabled={!handle || add.isPending} onClick={() => add.mutate()}>
              Add
            </button>
          </div>
          {add.isError && <p className="small" style={{ color: 'var(--red)' }}>{(add.error as Error).message}</p>}
        </div>
      )}
    </div>
  );
}
