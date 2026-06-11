import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  campaignMessages,
  createCampaign,
  deleteCampaign,
  generateMessages,
  getCampaign,
  listCampaigns,
  updateCampaignStatus,
} from './campaigns.service.ts';
import type { Platform } from '../../types/models.ts';

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
  platform: z.enum(['youtube', 'instagram', 'tiktok']),
  template_id: z.string(),
  daily_cap_override: z.number().int().min(0).max(1000).nullable().optional(),
});

const generateSchema = z.object({
  creatorIds: z.array(z.string()).min(1).max(500),
});

const statusSchema = z.object({
  status: z.enum(['draft', 'active', 'paused', 'done']),
});

export function registerCampaignRoutes(app: FastifyInstance): void {
  app.get('/api/campaigns', async () => ({ campaigns: listCampaigns() }));

  app.get('/api/campaigns/:id', async (req) => {
    const { id } = req.params as { id: string };
    return { campaign: getCampaign(id), messages: campaignMessages(id) };
  });

  app.post('/api/campaigns', async (req, reply) => {
    const input = createSchema.parse(req.body);
    reply.code(201);
    return createCampaign({ ...input, platform: input.platform as Platform });
  });

  app.patch('/api/campaigns/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { status } = statusSchema.parse(req.body);
    return updateCampaignStatus(id, status);
  });

  app.delete('/api/campaigns/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    deleteCampaign(id);
    reply.code(204);
    return null;
  });

  app.post('/api/campaigns/:id/generate', async (req) => {
    const { id } = req.params as { id: string };
    const { creatorIds } = generateSchema.parse(req.body);
    return generateMessages(id, creatorIds);
  });

  app.get('/api/campaigns/:id/messages', async (req) => {
    const { id } = req.params as { id: string };
    return { messages: campaignMessages(id) };
  });
}
