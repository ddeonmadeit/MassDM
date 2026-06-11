import { config } from '../../lib/config.ts';
import { badRequest, failedDependency } from '../../lib/errors.ts';
import { guessWebsite } from '../../lib/extract.ts';
import { bandFor } from '../../lib/audience.ts';
import type { AudienceBand } from '../../types/models.ts';
import { QUOTA_COST, canSpend, recordSpend } from './quota.ts';

const API = 'https://www.googleapis.com/youtube/v3';

export interface DiscoveryResult {
  platform: 'youtube';
  platform_id: string; // channelId
  handle: string | null;
  display_name: string;
  profile_url: string;
  description: string;
  subscriber_count: number | null;
  audience_band: AudienceBand | null;
  country: string | null;
  website_url: string | null;
  niche_tags: string[];
  thumbnail: string | null;
}

export interface SearchOptions {
  query: string;
  minSubs?: number;
  maxSubs?: number;
  maxResults?: number;
}

function ensureEnabled(): void {
  if (!config.youtube.enabled) {
    throw failedDependency(
      'YouTube discovery is disabled — set YOUTUBE_API_KEY in server/.env to enable it.',
    );
  }
}

async function ytFetch(path: string, params: Record<string, string>): Promise<any> {
  const url = new URL(`${API}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', config.youtube.apiKey);

  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 403 && /quota/i.test(text)) {
      throw failedDependency('YouTube API quota exceeded for today (resets midnight Pacific).');
    }
    throw failedDependency(`YouTube API error ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

/** Pull Wikipedia-category niche tags into readable labels. */
function topicLabels(topicCategories: string[] | undefined): string[] {
  if (!topicCategories) return [];
  return topicCategories
    .map((url) => decodeURIComponent(url.split('/').pop() ?? '').replace(/_/g, ' '))
    .filter(Boolean);
}

export async function searchChannels(opts: SearchOptions): Promise<DiscoveryResult[]> {
  ensureEnabled();
  if (!opts.query?.trim()) throw badRequest('A search query is required.');

  const maxResults = Math.min(Math.max(opts.maxResults ?? 25, 1), 50);

  if (!canSpend(QUOTA_COST.search + QUOTA_COST.channels)) {
    throw failedDependency(
      'Daily YouTube quota is nearly exhausted — try again after midnight Pacific, or reuse cached creators.',
    );
  }

  // 1) search.list (100 units) → channel ids
  const search = await ytFetch('search', {
    part: 'snippet',
    type: 'channel',
    q: opts.query,
    maxResults: String(maxResults),
    order: 'relevance',
  });
  recordSpend(QUOTA_COST.search);

  const channelIds: string[] = (search.items ?? [])
    .map((it: any) => it.id?.channelId ?? it.snippet?.channelId)
    .filter(Boolean);
  if (channelIds.length === 0) return [];

  // 2) channels.list (1 unit, batched up to 50 ids)
  const channels = await ytFetch('channels', {
    part: 'snippet,statistics,topicDetails,brandingSettings',
    id: channelIds.join(','),
    maxResults: '50',
  });
  recordSpend(QUOTA_COST.channels);

  const results: DiscoveryResult[] = (channels.items ?? []).map((ch: any): DiscoveryResult => {
    const subsRaw = ch.statistics?.subscriberCount;
    const hidden = ch.statistics?.hiddenSubscriberCount;
    const subs = hidden || subsRaw == null ? null : Number(subsRaw);
    const description: string =
      ch.snippet?.description || ch.brandingSettings?.channel?.description || '';
    const keywords: string = ch.brandingSettings?.channel?.keywords ?? '';
    const niche = [
      ...topicLabels(ch.topicDetails?.topicCategories),
      ...keywords.split(/\s+/).filter((w: string) => w.length > 2).slice(0, 6),
    ];
    return {
      platform: 'youtube',
      platform_id: ch.id,
      handle: ch.snippet?.customUrl ?? null,
      display_name: ch.snippet?.title ?? ch.id,
      profile_url: `https://www.youtube.com/channel/${ch.id}`,
      description,
      subscriber_count: subs,
      audience_band: bandFor(subs),
      country: ch.snippet?.country ?? ch.brandingSettings?.channel?.country ?? null,
      website_url: guessWebsite(description),
      niche_tags: [...new Set(niche)].slice(0, 10),
      thumbnail: ch.snippet?.thumbnails?.default?.url ?? null,
    };
  });

  // Audience-size filter (medium-to-large by default via the routes layer).
  return results.filter((r) => {
    if (opts.minSubs != null && (r.subscriber_count ?? 0) < opts.minSubs) return false;
    if (opts.maxSubs != null && (r.subscriber_count ?? Infinity) > opts.maxSubs) return false;
    return true;
  });
}
