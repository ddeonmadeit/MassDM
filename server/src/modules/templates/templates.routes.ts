import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  createTemplate,
  deleteTemplate,
  getTemplate,
  listTemplates,
  updateTemplate,
} from './templates.service.ts';

const templateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  platform: z.enum(['youtube', 'instagram', 'tiktok']).nullable().optional(),
  subject: z.string().max(500).nullable().optional(),
  body: z.string().trim().min(1).max(20_000),
});

export function registerTemplateRoutes(app: FastifyInstance): void {
  app.get('/api/templates', async () => ({ templates: listTemplates() }));

  app.get('/api/templates/:id', async (req) => {
    const { id } = req.params as { id: string };
    return getTemplate(id);
  });

  app.post('/api/templates', async (req, reply) => {
    const input = templateSchema.parse(req.body);
    reply.code(201);
    return createTemplate(input);
  });

  app.put('/api/templates/:id', async (req) => {
    const { id } = req.params as { id: string };
    const input = templateSchema.parse(req.body);
    return updateTemplate(id, input);
  });

  app.delete('/api/templates/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    deleteTemplate(id);
    reply.code(204);
    return null;
  });
}
