import { db } from '../../db/client.ts';
import { badRequest, notFound } from '../../lib/errors.ts';
import { nowIso } from '../../lib/dates.ts';
import { settingsPlatformFor } from '../../lib/platform.ts';
import { capStatus, incrementSent } from './rateLimiter.ts';
import { logEvent } from '../tracker/tracker.service.ts';
import type { Message, Platform, SettingsPlatform } from '../../types/models.ts';

export interface QueueRow extends Message {
  creator_name: string | null;
  creator_handle: string | null;
}

export interface QueueFilters {
  status?: string;
  channel?: string;
  campaignId?: string;
}

export function listQueue(filters: QueueFilters = {}): QueueRow[] {
  const where: string[] = [];
  const params: Record<string, unknown> = {};
  if (filters.status) {
    where.push('m.status = @status');
    params.status = filters.status;
  }
  if (filters.channel) {
    where.push('m.channel = @channel');
    params.channel = filters.channel;
  }
  if (filters.campaignId) {
    where.push('m.campaign_id = @campaignId');
    params.campaignId = filters.campaignId;
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return db
    .prepare(
      `SELECT m.*, c.display_name AS creator_name, c.handle AS creator_handle, c.profile_url AS creator_profile_url
         FROM messages m JOIN creators c ON c.id = m.creator_id
         ${whereSql}
         ORDER BY m.updated_at DESC`,
    )
    .all(params) as QueueRow[];
}

function getMessage(id: string): Message {
  const row = db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as Message | undefined;
  if (!row) throw notFound('Message not found');
  return row;
}

/** Approve a single message for sending (email → worker picks it up; manual → ready to send). */
export function approveMessage(id: string): Message {
  const msg = getMessage(id);
  if (msg.status !== 'pending_approval') {
    throw badRequest(`Message is "${msg.status}", only pending messages can be approved.`);
  }
  db.prepare(
    `UPDATE messages SET status = 'approved', approved_at = datetime('now'),
       scheduled_for = @now, updated_at = datetime('now') WHERE id = @id`,
  ).run({ id, now: nowIso() });
  return getMessage(id);
}

export function approveAll(campaignId: string): { approved: number } {
  const res = db
    .prepare(
      `UPDATE messages SET status = 'approved', approved_at = datetime('now'),
         scheduled_for = datetime('now'), updated_at = datetime('now')
       WHERE campaign_id = ? AND status = 'pending_approval'`,
    )
    .run(campaignId);
  return { approved: res.changes };
}

export function rejectMessage(id: string): Message {
  getMessage(id);
  db.prepare(
    `UPDATE messages SET status = 'skipped', error = 'rejected by user',
       updated_at = datetime('now') WHERE id = ?`,
  ).run(id);
  return getMessage(id);
}

/**
 * Record that a manual (Instagram/TikTok) DM was sent in the native app.
 * Enforces the per-platform daily cap to actively pace the user and protect
 * their account — blocks once the cap is hit.
 */
export function markSentManual(id: string): Message {
  const msg = getMessage(id);
  if (msg.channel !== 'manual_dm') {
    throw badRequest('Only manual DM messages are marked sent here; email sends automatically.');
  }
  if (msg.status !== 'approved' && msg.status !== 'pending_approval') {
    throw badRequest(`Message is "${msg.status}".`);
  }
  const platform = settingsPlatformFor(msg.platform as Platform) as SettingsPlatform;
  const cap = capStatus(platform);
  if (!cap.allowed) {
    throw badRequest(
      `Daily ${platform} cap reached (${cap.sent}/${cap.cap}). Pace yourself — continue tomorrow.`,
    );
  }
  db.prepare(
    `UPDATE messages SET status = 'marked_sent_manual', sent_at = datetime('now'),
       approved_at = COALESCE(approved_at, datetime('now')), updated_at = datetime('now')
     WHERE id = ?`,
  ).run(id);
  incrementSent(platform);
  logEvent({ creatorId: msg.creator_id, messageId: msg.id, platform, event: 'sent' });
  return getMessage(id);
}

export function allCaps() {
  const platforms: SettingsPlatform[] = ['email', 'instagram', 'tiktok'];
  return platforms.map((p) => capStatus(p));
}
