import type { Platform, SettingsPlatform, MessageChannel } from '../types/models.ts';

/**
 * Map a creator platform to the platform_settings row that governs it.
 * YouTube outreach happens over email, so it uses the 'email' settings.
 */
export function settingsPlatformFor(platform: Platform): SettingsPlatform {
  return platform === 'youtube' ? 'email' : platform;
}

/** YouTube → email (auto-send); Instagram/TikTok → manual DM. */
export function channelFor(platform: Platform): MessageChannel {
  return platform === 'youtube' ? 'email' : 'manual_dm';
}

export const PLATFORMS: Platform[] = ['youtube', 'instagram', 'tiktok'];
