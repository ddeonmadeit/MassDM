import type { ReactNode } from 'react';

export function fmtNumber(n: number | null | undefined): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

const STATUS_COLOR: Record<string, string> = {
  pending_approval: 'amber',
  approved: 'blue',
  sent: 'green',
  marked_sent_manual: 'green',
  failed: 'red',
  skipped: 'gray',
  replied: 'blue',
  interested: 'green',
  not_interested: 'gray',
  bounced: 'red',
  unsubscribed: 'red',
  found: 'green',
  not_found: 'gray',
};

export function Badge({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="muted">—</span>;
  const color = STATUS_COLOR[value] ?? 'gray';
  return <span className={`badge ${color}`}>{value.replace(/_/g, ' ')}</span>;
}

export function Banner({ tone, children }: { tone: 'amber' | 'blue' | 'red'; children: ReactNode }) {
  return <div className={`banner ${tone}`}>{children}</div>;
}

export function Tags({ json }: { json: string }) {
  let tags: string[] = [];
  try {
    tags = JSON.parse(json);
  } catch {
    tags = [];
  }
  if (tags.length === 0) return <span className="muted small">—</span>;
  return (
    <span>
      {tags.slice(0, 4).map((t) => (
        <span className="tag" key={t}>
          {t}
        </span>
      ))}
    </span>
  );
}
