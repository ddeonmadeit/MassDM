import { db } from '../../db/client.ts';
import { localDate } from '../../lib/dates.ts';
import { getSetting } from '../platformSettings/settings.service.ts';
import type { SettingsPlatform } from '../../types/models.ts';

export function sentToday(platform: SettingsPlatform): number {
  const row = db
    .prepare('SELECT sent_count FROM send_counters WHERE platform = ? AND date = ?')
    .get(platform, localDate()) as { sent_count: number } | undefined;
  return row?.sent_count ?? 0;
}

export function incrementSent(platform: SettingsPlatform): void {
  db.prepare(
    `INSERT INTO send_counters (platform, date, sent_count) VALUES (?, ?, 1)
     ON CONFLICT(platform, date) DO UPDATE SET sent_count = sent_count + 1`,
  ).run(platform, localDate());
}

export interface CapStatus {
  platform: SettingsPlatform;
  cap: number;
  sent: number;
  remaining: number;
  allowed: boolean;
}

export function capStatus(platform: SettingsPlatform): CapStatus {
  const setting = getSetting(platform);
  const sent = sentToday(platform);
  const cap = setting.daily_dm_cap;
  return {
    platform,
    cap,
    sent,
    remaining: Math.max(0, cap - sent),
    allowed: sent < cap,
  };
}
