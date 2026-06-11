import { db } from '../../db/client.ts';
import { newId } from '../../lib/ids.ts';
import { badRequest, notFound } from '../../lib/errors.ts';
import { channelFor } from '../../lib/platform.ts';
import { getTemplate } from '../templates/templates.service.ts';
import { renderForCreator } from '../composer/composer.service.ts';
import { isSuppressed } from '../unsubscribe/suppression.service.ts';
import type { Campaign, Creator, Message, MessageStatus, Platform } from '../../types/models.ts';

export function listCampaigns(): Campaign[] {
  return db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all() as Campaign[];
}

export function getCampaign(id: string): Campaign {
  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id) as Campaign | undefined;
  if (!row) throw notFound('Campaign not found');
  return row;
}

export interface CampaignInput {
  name: string;
  platform: Platform;
  template_id: string;
  daily_cap_override?: number | null;
}

export function createCampaign(input: CampaignInput): Campaign {
  getTemplate(input.template_id); // validates existence
  const id = newId();
  db.prepare(
    `INSERT INTO campaigns (id, name, platform, template_id, daily_cap_override)
     VALUES (@id, @name, @platform, @template_id, @daily_cap_override)`,
  ).run({
    id,
    name: input.name,
    platform: input.platform,
    template_id: input.template_id,
    daily_cap_override: input.daily_cap_override ?? null,
  });
  return getCampaign(id);
}

export function updateCampaignStatus(id: string, status: string): Campaign {
  getCampaign(id);
  db.prepare("UPDATE campaigns SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
    status,
    id,
  );
  return getCampaign(id);
}

export function deleteCampaign(id: string): void {
  const res = db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
  if (res.changes === 0) throw notFound('Campaign not found');
}

export interface GenerateSummary {
  queued: number;
  skipped: number;
  details: Array<{ creatorId: string; status: MessageStatus; reason?: string }>;
}

/**
 * Render one message per creator into the campaign's approval queue.
 * Messages enter `pending_approval` — nothing sends until the user approves.
 * Creators that can't be reached (no email / missing tokens / suppressed) become
 * `skipped` with a reason, so the user can see exactly who was left out and why.
 */
export function generateMessages(campaignId: string, creatorIds: string[]): GenerateSummary {
  const campaign = getCampaign(campaignId);
  const template = getTemplate(campaign.template_id);
  if (creatorIds.length === 0) throw badRequest('Select at least one creator.');

  const summary: GenerateSummary = { queued: 0, skipped: 0, details: [] };

  const upsert = db.prepare(
    `INSERT INTO messages
       (id, campaign_id, creator_id, platform, channel, to_email, rendered_subject, rendered_body, status, error)
     VALUES (@id, @campaign_id, @creator_id, @platform, @channel, @to_email, @rendered_subject, @rendered_body, @status, @error)
     ON CONFLICT(campaign_id, creator_id) DO UPDATE SET
       channel = excluded.channel, to_email = excluded.to_email,
       rendered_subject = excluded.rendered_subject, rendered_body = excluded.rendered_body,
       status = excluded.status, error = excluded.error, updated_at = datetime('now')
     WHERE messages.status IN ('pending_approval','skipped','failed')`,
  );

  const tx = db.transaction(() => {
    for (const creatorId of creatorIds) {
      const creator = db.prepare('SELECT * FROM creators WHERE id = ?').get(creatorId) as
        | Creator
        | undefined;
      if (!creator) {
        summary.skipped++;
        summary.details.push({ creatorId, status: 'skipped', reason: 'creator not found' });
        continue;
      }
      if (creator.platform !== campaign.platform) {
        summary.skipped++;
        summary.details.push({
          creatorId,
          status: 'skipped',
          reason: `platform mismatch (campaign is ${campaign.platform})`,
        });
        continue;
      }

      const channel = channelFor(creator.platform as Platform);
      const rendered = renderForCreator(template, creator);

      let status: MessageStatus = 'pending_approval';
      let error: string | null = null;
      let toEmail: string | null = null;

      if (rendered.missing.length > 0) {
        status = 'skipped';
        error = `missing personalization: ${rendered.missing.map((t) => `{${t}}`).join(', ')}`;
      } else if (channel === 'email') {
        if (!creator.business_email) {
          status = 'skipped';
          error = 'no public email found (run email finder)';
        } else if (isSuppressed(creator.business_email)) {
          status = 'skipped';
          error = 'recipient is on the suppression list';
        } else {
          toEmail = creator.business_email;
        }
      }

      upsert.run({
        id: newId(),
        campaign_id: campaignId,
        creator_id: creatorId,
        platform: creator.platform,
        channel,
        to_email: toEmail,
        rendered_subject: rendered.subject,
        rendered_body: rendered.body,
        status,
        error,
      });

      if (status === 'skipped') {
        summary.skipped++;
        summary.details.push({ creatorId, status, reason: error ?? undefined });
      } else {
        summary.queued++;
        summary.details.push({ creatorId, status });
      }
    }
  });
  tx();
  return summary;
}

export function campaignMessages(campaignId: string): Message[] {
  getCampaign(campaignId);
  return db
    .prepare('SELECT * FROM messages WHERE campaign_id = ? ORDER BY created_at DESC')
    .all(campaignId) as Message[];
}
