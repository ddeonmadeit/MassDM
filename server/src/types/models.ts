export type Platform = 'youtube' | 'instagram' | 'tiktok';
export type SettingsPlatform = 'email' | 'instagram' | 'tiktok';
export type AudienceBand = 'small' | 'medium' | 'large';
export type MessageChannel = 'email' | 'manual_dm';

export type MessageStatus =
  | 'pending_approval'
  | 'approved'
  | 'sent'
  | 'failed'
  | 'skipped'
  | 'marked_sent_manual';

export type ContactEvent =
  | 'sent'
  | 'replied'
  | 'interested'
  | 'not_interested'
  | 'bounced'
  | 'unsubscribed';

export interface Creator {
  id: string;
  platform: Platform;
  platform_id: string;
  handle: string | null;
  display_name: string | null;
  profile_url: string | null;
  niche_tags: string; // JSON array
  subscriber_count: number | null;
  audience_band: AudienceBand | null;
  country: string | null;
  is_eu: number;
  website_url: string | null;
  business_email: string | null;
  email_source: string | null;
  email_status: string;
  raw_meta: string | null;
  created_at: string;
  updated_at: string;
}

export interface Template {
  id: string;
  name: string;
  platform: string | null;
  subject: string | null;
  body: string;
  required_tokens: string; // JSON array
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  platform: string;
  template_id: string;
  daily_cap_override: number | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  campaign_id: string;
  creator_id: string;
  platform: string;
  channel: MessageChannel;
  to_email: string | null;
  rendered_subject: string | null;
  rendered_body: string;
  status: MessageStatus;
  scheduled_for: string | null;
  sent_at: string | null;
  resend_message_id: string | null;
  error: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformSettings {
  platform: SettingsPlatform;
  label: string;
  send_mode: 'auto_email' | 'manual';
  daily_dm_cap: number;
  daily_follow_cap: number | null;
  hourly_cap: number | null;
  tos_notes: string;
  updated_at: string;
}
