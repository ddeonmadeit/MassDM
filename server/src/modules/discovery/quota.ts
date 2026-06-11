import { db } from '../../db/client.ts';
import { config } from '../../lib/config.ts';
import { pacificDate } from '../../lib/dates.ts';

/** Quota cost per YouTube Data API method (units). */
export const QUOTA_COST = {
  search: 100,
  channels: 1,
  playlistItems: 1,
} as const;

export function unitsUsedToday(): number {
  const row = db
    .prepare('SELECT units_used FROM quota_usage WHERE date = ?')
    .get(pacificDate()) as { units_used: number } | undefined;
  return row?.units_used ?? 0;
}

export function quotaRemaining(): number {
  return Math.max(0, config.youtube.dailyQuota - unitsUsedToday());
}

export function canSpend(units: number): boolean {
  return unitsUsedToday() + units <= config.youtube.dailyQuota;
}

export function recordSpend(units: number): void {
  const date = pacificDate();
  db.prepare(
    `INSERT INTO quota_usage (date, units_used) VALUES (?, ?)
     ON CONFLICT(date) DO UPDATE SET units_used = units_used + excluded.units_used`,
  ).run(date, units);
}

export function quotaStatus() {
  const used = unitsUsedToday();
  return {
    date: pacificDate(),
    dailyQuota: config.youtube.dailyQuota,
    used,
    remaining: Math.max(0, config.youtube.dailyQuota - used),
    searchesRemaining: Math.floor(Math.max(0, config.youtube.dailyQuota - used) / QUOTA_COST.search),
  };
}
