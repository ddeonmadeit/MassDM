import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { addSuppression, listSuppression } from './suppression.service.ts';

const addSchema = z.object({
  email: z.string().email(),
  reason: z.enum(['manual', 'complaint', 'bounced']).default('manual'),
});

export function registerSuppressionRoutes(app: FastifyInstance): void {
  app.get('/api/suppression', async () => ({ suppression: listSuppression() }));

  app.post('/api/suppression', async (req, reply) => {
    const { email, reason } = addSchema.parse(req.body);
    addSuppression({ email, reason });
    reply.code(201);
    return { ok: true };
  });
}
