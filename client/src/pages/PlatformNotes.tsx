import { useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.ts';
import type { PlatformSettings } from '../types.ts';

/** Minimal markdown: **bold**, `code`, and "- " bullets. No external dependency. */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`') && p.endsWith('`')) return <span className="mono" key={i}>{p.slice(1, -1)}</span>;
    return <span key={i}>{p}</span>;
  });
}

function Markdown({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="small" style={{ lineHeight: 1.55 }}>
      {lines.map((line, i) => {
        if (line.trim() === '') return <div key={i} style={{ height: '0.5rem' }} />;
        if (line.startsWith('- ')) return <div key={i} style={{ paddingLeft: '1rem' }}>• {renderInline(line.slice(2))}</div>;
        return <div key={i}>{renderInline(line)}</div>;
      })}
    </div>
  );
}

export function PlatformNotes() {
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => api.get<{ settings: PlatformSettings[] }>('/api/platform-settings') });

  return (
    <div>
      <h1 className="page-title">Platform Notes & Limits</h1>
      <p className="page-sub">
        Current ToS guidance and the daily caps this tool enforces. Caps are conservative by default —
        raise them gradually as your accounts and sending domain mature.
      </p>

      {(settings.data?.settings ?? []).map((s) => (
        <PlatformCard key={s.platform} setting={s} />
      ))}
    </div>
  );
}

function PlatformCard({ setting }: { setting: PlatformSettings }) {
  const qc = useQueryClient();
  const [cap, setCap] = useState(setting.daily_dm_cap);
  const [editing, setEditing] = useState(false);

  const save = useMutation({
    mutationFn: () => api.patch(`/api/platform-settings/${setting.platform}`, { daily_dm_cap: cap }),
    onSuccess: () => {
      setEditing(false);
      qc.invalidateQueries({ queryKey: ['settings'] });
      qc.invalidateQueries({ queryKey: ['caps'] });
    },
  });

  return (
    <div className="card">
      <div className="row">
        <h3 className="grow" style={{ margin: 0 }}>
          {setting.label}
        </h3>
        <span className={`badge ${setting.send_mode === 'auto_email' ? 'green' : 'amber'}`}>
          {setting.send_mode === 'auto_email' ? 'auto-send (email)' : 'manual send'}
        </span>
      </div>

      <div className="row" style={{ margin: '0.9rem 0' }}>
        <div>
          <label>Daily message cap</label>
          {editing ? (
            <div className="row">
              <input type="number" value={cap} onChange={(e) => setCap(Number(e.target.value))} style={{ width: 90 }} />
              <button className="sm primary" onClick={() => save.mutate()}>
                Save
              </button>
              <button className="sm" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <div className="row">
              <strong>{setting.daily_dm_cap}/day</strong>
              <button className="sm" onClick={() => setEditing(true)}>
                Edit
              </button>
            </div>
          )}
        </div>
        {setting.daily_follow_cap != null && (
          <div>
            <label>Daily follow cap (guideline)</label>
            <strong>{setting.daily_follow_cap}/day</strong>
          </div>
        )}
      </div>

      <Markdown text={setting.tos_notes} />
    </div>
  );
}
