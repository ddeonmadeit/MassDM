export type Platform = 'youtube' | 'instagram' | 'tiktok';

export interface Creator {
  id: string;
  platform: Platform;
  platform_id: string;
  handle: string | null;
  display_name: string | null;
  profile_url: string | null;
  niche_tags: string;
  subscriber_count: number | null;
  audience_band: 'small' | 'medium' | 'large' | null;
  country: string | null;
  is_eu: number;
  website_url: string | null;
  business_email: string | null;
  email_source: string | null;
  email_status: string;
  latest_status?: string | null;
}

export interface Template {
  id: string;
  name: string;
  platform: string | null;
  subject: string | null;
  body: string;
  required_tokens: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  platform: Platform;
  template_id: string;
  daily_cap_override: number | null;
  status: string;
  created_at: string;
}

export interface Message {
  id: string;
  campaign_id: string;
  creator_id: string;
  platform: string;
  channel: 'email' | 'manual_dm';
  to_email: string | null;
  rendered_subject: string | null;
  rendered_body: string;
  status: string;
  error: string | null;
  sent_at: string | null;
  creator_name?: string | null;
  creator_handle?: string | null;
}

export interface PlatformSettings {
  platform: 'email' | 'instagram' | 'tiktok';
  label: string;
  send_mode: 'auto_email' | 'manual';
  daily_dm_cap: number;
  daily_follow_cap: number | null;
  hourly_cap: number | null;
  tos_notes: string;
}

export interface CapStatus {
  platform: string;
  cap: number;
  sent: number;
  remaining: number;
  allowed: boolean;
}

export interface SystemStatus {
  youtube: { enabled: boolean };
  resend: { enabled: boolean; fromEmail: string | null; hasPostalAddress: boolean };
  publicBaseUrl: string;
}
