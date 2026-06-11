import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { listContactLog, logEvent, trackerOverview } from './tracker.service.ts';
import { getCreator } from '../creators/creators.service.ts';
import { settingsPlatformFor } from '../../lib/platform.ts';
import type { Platform } from '../../types/models.ts';

const eventSchema = z.object({
  event: z.enum(['replied', 'interested', 'not_interested', 'bounced', 'unsubscribed']),
  note: z.string().max(2000).optional(),
});

export function registerTrackerRoutes(app: FastifyInstance): void {
  app.get('/api/tracker/overview', async () => trackerOverview());

  app.get('/api/tracker/log', async (req) => {
    const { creatorId } = req.query as { creatorId?: string };
    return { events: listContactLog(creatorId) };
  });

  app.post('/api/tracker/:creatorId/event', async (req, reply) => {
    const { creatorId } = req.params as { creatorId: string };
    const { event, note } = eventSchema.parse(req.body);
    const creator = getCreator(creatorId);
    logEvent({
      creatorId,
      platform: settingsPlatformFor(creator.platform as Platform),
      event,
      note,
    });
    reply.code(201);
    return { ok: true };
  });
}
