import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { config } from '../../lib/config.ts';
import { AUDIENCE_THRESHOLDS } from '../../lib/audience.ts';
import { getCreator, upsertCreator } from '../creators/creators.service.ts';
import { searchChannels } from './youtube.client.ts';
import { quotaStatus } from './quota.ts';

const searchSchema = z.object({
  q: z.string().trim().min(1),
  minSubs: z.coerce.number().int().nonnegative().optional(),
  maxSubs: z.coerce.number().int().positive().optional(),
  maxResults: z.coerce.number().int().min(1).max(50).optional(),
});

export function registerDiscoveryRoutes(app: FastifyInstance): void {
  app.get('/api/discovery/status', async () => {
    return {
      enabled: config.youtube.enabled,
      quota: config.youtube.enabled ? quotaStatus() : null,
    };
  });

  app.get('/api/discovery/search', async (req) => {
    const params = searchSchema.parse(req.query);
    // Default to medium-to-large to match the targeting goal.
    const minSubs = params.minSubs ?? AUDIENCE_THRESHOLDS.mediumMin;

    const results = await searchChannels({
      query: params.q,
      minSubs,
      maxSubs: params.maxSubs,
      maxResults: params.maxResults,
    });

    // Cache every result into `creators` so re-browsing costs zero quota.
    const creators = results.map((r) =>
      getCreator(
        upsertCreator({
          platform: r.platform,
          platform_id: r.platform_id,
          handle: r.handle,
          display_name: r.display_name,
          profile_url: r.profile_url,
          niche_tags: r.niche_tags,
          subscriber_count: r.subscriber_count,
          country: r.country,
          website_url: r.website_url,
          raw_meta: { source: 'youtube_search', description: r.description, thumbnail: r.thumbnail },
        }).id,
      ),
    );

    return { count: creators.length, quota: quotaStatus(), creators };
  });
}
