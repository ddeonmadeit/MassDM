import { db } from '../../db/client.ts';
import { bandFor } from '../../lib/audience.ts';
import { isEuCountry } from '../../lib/eu.ts';
import { newId } from '../../lib/ids.ts';
import { notFound } from '../../lib/errors.ts';
import type { Creator, Platform } from '../../types/models.ts';

export interface CreatorWithStatus extends Creator {
  latest_status: string | null;
}

export interface CreatorFilters {
  platform?: string;
  band?: string;
  search?: string;
  hasEmail?: boolean;
  limit?: number;
  offset?: number;
}

const LATEST_STATUS_SQL = `
  (SELECT cl.event FROM contact_log cl
    WHERE cl.creator_id = creators.id
    ORDER BY cl.occurred_at DESC, cl.rowid DESC LIMIT 1) AS latest_status
`;

export function listCreators(filters: CreatorFilters = {}): CreatorWithStatus[] {
  const where: string[] = [];
  const params: Record<string, unknown> = {};
  if (filters.platform) {
    where.push('platform = @platform');
    params.platform = filters.platform;
  }
  if (filters.band) {
    where.push('audience_band = @band');
    params.band = filters.band;
  }
  if (filters.hasEmail) {
    where.push("business_email IS NOT NULL AND business_email <> ''");
  }
  if (filters.search) {
    where.push('(display_name LIKE @q OR handle LIKE @q OR niche_tags LIKE @q)');
    params.q = `%${filters.search}%`;
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  params.limit = filters.limit ?? 100;
  params.offset = filters.offset ?? 0;
  return db
    .prepare(
      `SELECT *, ${LATEST_STATUS_SQL} FROM creators
       ${whereSql}
       ORDER BY subscriber_count DESC NULLS LAST, created_at DESC
       LIMIT @limit OFFSET @offset`,
    )
    .all(params) as CreatorWithStatus[];
}

export function getCreator(id: string): CreatorWithStatus {
  const row = db
    .prepare(`SELECT *, ${LATEST_STATUS_SQL} FROM creators WHERE id = ?`)
    .get(id) as CreatorWithStatus | undefined;
  if (!row) throw notFound('Creator not found');
  return row;
}

export interface UpsertCreatorInput {
  platform: Platform;
  platform_id: string;
  handle?: string | null;
  display_name?: string | null;
  profile_url?: string | null;
  niche_tags?: string[];
  subscriber_count?: number | null;
  country?: string | null;
  website_url?: string | null;
  raw_meta?: unknown;
}

/** Insert or update a creator keyed by (platform, platform_id). Discovery uses this. */
export function upsertCreator(input: UpsertCreatorInput): Creator {
  const existing = db
    .prepare('SELECT * FROM creators WHERE platform = ? AND platform_id = ?')
    .get(input.platform, input.platform_id) as Creator | undefined;

  const band = bandFor(input.subscriber_count ?? existing?.subscriber_count ?? null);
  const isEu = isEuCountry(input.country ?? existing?.country) ? 1 : 0;
  const nicheTags = JSON.stringify(input.niche_tags ?? (existing ? JSON.parse(existing.niche_tags) : []));
  const rawMeta = input.raw_meta !== undefined ? JSON.stringify(input.raw_meta) : existing?.raw_meta ?? null;

  if (existing) {
    db.prepare(
      `UPDATE creators SET
         handle = @handle, display_name = @display_name, profile_url = @profile_url,
         niche_tags = @niche_tags, subscriber_count = @subscriber_count, audience_band = @audience_band,
         country = @country, is_eu = @is_eu, website_url = @website_url, raw_meta = @raw_meta,
         updated_at = datetime('now')
       WHERE id = @id`,
    ).run({
      id: existing.id,
      handle: input.handle ?? existing.handle,
      display_name: input.display_name ?? existing.display_name,
      profile_url: input.profile_url ?? existing.profile_url,
      niche_tags: nicheTags,
      subscriber_count: input.subscriber_count ?? existing.subscriber_count,
      audience_band: band,
      country: input.country ?? existing.country,
      is_eu: isEu,
      website_url: input.website_url ?? existing.website_url,
      raw_meta: rawMeta,
    });
    return db.prepare('SELECT * FROM creators WHERE id = ?').get(existing.id) as Creator;
  }

  const id = newId();
  db.prepare(
    `INSERT INTO creators
       (id, platform, platform_id, handle, display_name, profile_url, niche_tags,
        subscriber_count, audience_band, country, is_eu, website_url, raw_meta)
     VALUES (@id, @platform, @platform_id, @handle, @display_name, @profile_url, @niche_tags,
        @subscriber_count, @audience_band, @country, @is_eu, @website_url, @raw_meta)`,
  ).run({
    id,
    platform: input.platform,
    platform_id: input.platform_id,
    handle: input.handle ?? null,
    display_name: input.display_name ?? null,
    profile_url: input.profile_url ?? null,
    niche_tags: nicheTags,
    subscriber_count: input.subscriber_count ?? null,
    audience_band: band,
    country: input.country ?? null,
    is_eu: isEu,
    website_url: input.website_url ?? null,
    raw_meta: rawMeta,
  });
  return db.prepare('SELECT * FROM creators WHERE id = ?').get(id) as Creator;
}

export interface UpdateCreatorPatch {
  website_url?: string | null;
  business_email?: string | null;
  email_source?: string | null;
  email_status?: string;
  niche_tags?: string[];
  display_name?: string | null;
}

export function updateCreator(id: string, patch: UpdateCreatorPatch): Creator {
  const existing = getCreator(id);
  db.prepare(
    `UPDATE creators SET
       website_url = @website_url, business_email = @business_email,
       email_source = @email_source, email_status = @email_status,
       niche_tags = @niche_tags, display_name = @display_name,
       updated_at = datetime('now')
     WHERE id = @id`,
  ).run({
    id,
    website_url: patch.website_url === undefined ? existing.website_url : patch.website_url,
    business_email: patch.business_email === undefined ? existing.business_email : patch.business_email,
    email_source: patch.email_source === undefined ? existing.email_source : patch.email_source,
    email_status: patch.email_status ?? existing.email_status,
    niche_tags: patch.niche_tags ? JSON.stringify(patch.niche_tags) : existing.niche_tags,
    display_name: patch.display_name === undefined ? existing.display_name : patch.display_name,
  });
  return db.prepare('SELECT * FROM creators WHERE id = ?').get(id) as Creator;
}

export function deleteCreator(id: string): void {
  const res = db.prepare('DELETE FROM creators WHERE id = ?').run(id);
  if (res.changes === 0) throw notFound('Creator not found');
}
