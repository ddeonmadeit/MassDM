import { db } from '../../db/client.ts';
import { notFound } from '../../lib/errors.ts';
import type { PlatformSettings, SettingsPlatform } from '../../types/models.ts';

export function listSettings(): PlatformSettings[] {
  return db.prepare('SELECT * FROM platform_settings ORDER BY platform').all() as PlatformSettings[];
}

export function getSetting(platform: SettingsPlatform): PlatformSettings {
  const row = db
    .prepare('SELECT * FROM platform_settings WHERE platform = ?')
    .get(platform) as PlatformSettings | undefined;
  if (!row) throw notFound(`No settings for platform "${platform}"`);
  return row;
}

export interface SettingsPatch {
  daily_dm_cap?: number;
  daily_follow_cap?: number | null;
  hourly_cap?: number | null;
  tos_notes?: string;
}

export function updateSetting(platform: SettingsPlatform, patch: SettingsPatch): PlatformSettings {
  const current = getSetting(platform);
  const next = {
    daily_dm_cap: patch.daily_dm_cap ?? current.daily_dm_cap,
    daily_follow_cap: patch.daily_follow_cap === undefined ? current.daily_follow_cap : patch.daily_follow_cap,
    hourly_cap: patch.hourly_cap === undefined ? current.hourly_cap : patch.hourly_cap,
    tos_notes: patch.tos_notes ?? current.tos_notes,
  };
  db.prepare(
    `UPDATE platform_settings
       SET daily_dm_cap = @daily_dm_cap,
           daily_follow_cap = @daily_follow_cap,
           hourly_cap = @hourly_cap,
           tos_notes = @tos_notes,
           updated_at = datetime('now')
     WHERE platform = @platform`,
  ).run({ ...next, platform });
  return getSetting(platform);
}
