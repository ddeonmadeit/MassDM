import type { FastifyInstance } from 'fastify';
import {
  allCaps,
  approveAll,
  approveMessage,
  listQueue,
  markSentManual,
  rejectMessage,
} from './queue.service.ts';

export function registerQueueRoutes(app: FastifyInstance): void {
  app.get('/api/queue', async (req) => {
    const q = req.query as Record<string, string | undefined>;
    return { messages: listQueue({ status: q.status, channel: q.channel, campaignId: q.campaignId }) };
  });

  app.get('/api/queue/caps', async () => ({ caps: allCaps() }));

  app.post('/api/queue/:id/approve', async (req) => {
    const { id } = req.params as { id: string };
    return approveMessage(id);
  });

  app.post('/api/queue/:id/reject', async (req) => {
    const { id } = req.params as { id: string };
    return rejectMessage(id);
  });

  app.post('/api/queue/:id/mark-sent', async (req) => {
    const { id } = req.params as { id: string };
    return markSentManual(id);
  });

  app.post('/api/campaigns/:campaignId/approve-all', async (req) => {
    const { campaignId } = req.params as { campaignId: string };
    return approveAll(campaignId);
  });
}
