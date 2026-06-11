import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  deleteCreator,
  getCreator,
  listCreators,
  updateCreator,
  upsertCreator,
} from './creators.service.ts';
import type { Platform } from '../../types/models.ts';

const manualSchema = z.object({
  platform: z.enum(['youtube', 'instagram', 'tiktok']),
  handle: z.string().trim().min(1),
  display_name: z.string().trim().optional(),
  profile_url: z.string().url().optional(),
  website_url: z.string().url().optional(),
  niche_tags: z.array(z.string()).optional(),
  subscriber_count: z.number().int().nonnegative().optional(),
  country: z.string().length(2).optional(),
});

const patchSchema = z.object({
  website_url: z.string().url().nullable().optional(),
  business_email: z.string().email().nullable().optional(),
  email_source: z.string().nullable().optional(),
  email_status: z.string().optional(),
  niche_tags: z.array(z.string()).optional(),
  display_name: z.string().nullable().optional(),
});

export function registerCreatorRoutes(app: FastifyInstance): void {
  app.get('/api/creators', async (req) => {
    const q = req.query as Record<string, string | undefined>;
    const creators = listCreators({
      platform: q.platform,
      band: q.band,
      search: q.search,
      hasEmail: q.hasEmail === 'true',
      limit: q.limit ? Number(q.limit) : undefined,
      offset: q.offset ? Number(q.offset) : undefined,
    });
    return { creators };
  });

  app.get('/api/creators/:id', async (req) => {
    const { id } = req.params as { id: string };
    return getCreator(id);
  });

  app.post('/api/creators', async (req, reply) => {
    const input = manualSchema.parse(req.body);
    const creator = upsertCreator({
      platform: input.platform as Platform,
      platform_id: input.handle.replace(/^@/, ''),
      handle: input.handle,
      display_name: input.display_name ?? input.handle,
      profile_url: input.profile_url ?? null,
      website_url: input.website_url ?? null,
      niche_tags: input.niche_tags ?? [],
      subscriber_count: input.subscriber_count ?? null,
      country: input.country ?? null,
      raw_meta: { source: 'manual' },
    });
    reply.code(201);
    return creator;
  });

  app.patch('/api/creators/:id', async (req) => {
    const { id } = req.params as { id: string };
    const patch = patchSchema.parse(req.body);
    return updateCreator(id, patch);
  });

  app.delete('/api/creators/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    deleteCreator(id);
    reply.code(204);
    return null;
  });
}
