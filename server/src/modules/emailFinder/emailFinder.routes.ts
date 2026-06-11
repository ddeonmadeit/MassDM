import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { resolveCreatorEmail } from './emailFinder.service.ts';

const batchSchema = z.object({
  creatorIds: z.array(z.string()).min(1).max(50),
});

export function registerEmailFinderRoutes(app: FastifyInstance): void {
  app.post('/api/email-finder/resolve/:creatorId', async (req) => {
    const { creatorId } = req.params as { creatorId: string };
    return resolveCreatorEmail(creatorId);
  });

  // Sequential + throttled inside the scraper; capped at 50 per call.
  app.post('/api/email-finder/resolve-batch', async (req) => {
    const { creatorIds } = batchSchema.parse(req.body);
    const results = [];
    for (const id of creatorIds) {
      try {
        results.push(await resolveCreatorEmail(id));
      } catch (err) {
        results.push({
          creatorId: id,
          email: null,
          email_source: null,
          email_status: 'not_found' as const,
          detail: err instanceof Error ? err.message : 'error',
        });
      }
    }
    const found = results.filter((r) => r.email_status === 'found').length;
    return { total: results.length, found, skipped: results.length - found, results };
  });
}
