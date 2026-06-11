import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSetting, listSettings, updateSetting } from './settings.service.ts';
import type { SettingsPlatform } from '../../types/models.ts';

const patchSchema = z.object({
  daily_dm_cap: z.number().int().min(0).max(1000).optional(),
  daily_follow_cap: z.number().int().min(0).max(5000).nullable().optional(),
  hourly_cap: z.number().int().min(0).max(1000).nullable().optional(),
  tos_notes: z.string().max(20_000).optional(),
});

const PLATFORMS = new Set(['email', 'instagram', 'tiktok']);

export function registerSettingsRoutes(app: FastifyInstance): void {
  app.get('/api/platform-settings', async () => {
    return { settings: listSettings() };
  });

  app.get('/api/platform-settings/:platform', async (req) => {
    const { platform } = req.params as { platform: string };
    return getSetting(platform as SettingsPlatform);
  });

  app.patch('/api/platform-settings/:platform', async (req) => {
    const { platform } = req.params as { platform: string };
    if (!PLATFORMS.has(platform)) {
      return { error: 'Unknown platform' };
    }
    const patch = patchSchema.parse(req.body);
    return updateSetting(platform as SettingsPlatform, patch);
  });
}
