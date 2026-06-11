/**
 * SQLite schema, applied idempotently on every boot (CREATE TABLE IF NOT EXISTS).
 * Single-user local app, so this hand-written DDL replaces a migration tool.
 */
export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS creators (
  id                TEXT PRIMARY KEY,
  platform          TEXT NOT NULL,                 -- 'youtube' | 'instagram' | 'tiktok'
  platform_id       TEXT NOT NULL,                 -- channelId / handle
  handle            TEXT,
  display_name      TEXT,
  profile_url       TEXT,
  niche_tags        TEXT NOT NULL DEFAULT '[]',    -- JSON array
  subscriber_count  INTEGER,
  audience_band     TEXT,                          -- 'small' | 'medium' | 'large'
  country           TEXT,
  is_eu             INTEGER NOT NULL DEFAULT 0,
  website_url       TEXT,
  business_email    TEXT,
  email_source      TEXT,                          -- 'site' | 'channel_description' | 'manual'
  email_status      TEXT NOT NULL DEFAULT 'unknown', -- 'unknown'|'found'|'not_found'
  raw_meta          TEXT,                          -- JSON snapshot
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (platform, platform_id)
);
CREATE INDEX IF NOT EXISTS idx_creators_platform ON creators (platform);
CREATE INDEX IF NOT EXISTS idx_creators_band ON creators (audience_band);

CREATE TABLE IF NOT EXISTS templates (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  platform        TEXT,                            -- null = any platform
  subject         TEXT,                            -- email only
  body            TEXT NOT NULL,
  required_tokens TEXT NOT NULL DEFAULT '[]',      -- JSON array
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campaigns (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  platform           TEXT NOT NULL,
  template_id        TEXT NOT NULL REFERENCES templates(id) ON DELETE RESTRICT,
  daily_cap_override INTEGER,
  status             TEXT NOT NULL DEFAULT 'draft', -- 'draft'|'active'|'paused'|'done'
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id                  TEXT PRIMARY KEY,
  campaign_id         TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  creator_id          TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  platform            TEXT NOT NULL,
  channel             TEXT NOT NULL,               -- 'email' | 'manual_dm'
  to_email            TEXT,
  rendered_subject    TEXT,
  rendered_body       TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'pending_approval',
  -- 'pending_approval'|'approved'|'sent'|'failed'|'skipped'|'marked_sent_manual'
  scheduled_for       TEXT,
  sent_at             TEXT,
  resend_message_id   TEXT,
  error               TEXT,
  approved_at         TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (campaign_id, creator_id)
);
CREATE INDEX IF NOT EXISTS idx_messages_status ON messages (status);
CREATE INDEX IF NOT EXISTS idx_messages_platform ON messages (platform);

CREATE TABLE IF NOT EXISTS contact_log (
  id          TEXT PRIMARY KEY,
  creator_id  TEXT NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  message_id  TEXT REFERENCES messages(id) ON DELETE SET NULL,
  platform    TEXT NOT NULL,
  event       TEXT NOT NULL, -- 'sent'|'replied'|'interested'|'not_interested'|'bounced'|'unsubscribed'
  note        TEXT,
  occurred_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contact_log_creator ON contact_log (creator_id);

CREATE TABLE IF NOT EXISTS platform_settings (
  platform        TEXT PRIMARY KEY,                -- 'email'|'instagram'|'tiktok'
  label           TEXT NOT NULL,
  send_mode       TEXT NOT NULL,                   -- 'auto_email' | 'manual'
  daily_dm_cap    INTEGER NOT NULL,
  daily_follow_cap INTEGER,
  hourly_cap      INTEGER,
  tos_notes       TEXT NOT NULL DEFAULT '',        -- markdown
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS suppression_list (
  id         TEXT PRIMARY KEY,
  email      TEXT UNIQUE,
  creator_id TEXT REFERENCES creators(id) ON DELETE SET NULL,
  reason     TEXT NOT NULL,                        -- 'unsubscribed'|'bounced'|'manual'|'complaint'
  token      TEXT,                                 -- unsubscribe token (if applicable)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quota_usage (
  date       TEXT PRIMARY KEY,                     -- YYYY-MM-DD (Pacific)
  units_used INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS send_counters (
  platform   TEXT NOT NULL,
  date       TEXT NOT NULL,                        -- YYYY-MM-DD (local)
  sent_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (platform, date)
);

CREATE TABLE IF NOT EXISTS unsubscribe_tokens (
  token      TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  creator_id TEXT REFERENCES creators(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;
