import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getTemplate } from '../templates/templates.service.ts';
import { getCreator } from '../creators/creators.service.ts';
import { renderForCreator } from './composer.service.ts';
import { ALLOWED_TOKENS } from './tokens.ts';

const previewSchema = z.object({
  templateId: z.string(),
  creatorId: z.string(),
});

export function registerComposerRoutes(app: FastifyInstance): void {
  app.get('/api/composer/tokens', async () => ({ tokens: ALLOWED_TOKENS }));

  app.post('/api/composer/preview', async (req) => {
    const { templateId, creatorId } = previewSchema.parse(req.body);
    const template = getTemplate(templateId);
    const creator = getCreator(creatorId);
    const rendered = renderForCreator(template, creator);
    return {
      ...rendered,
      creator: { id: creator.id, display_name: creator.display_name, platform: creator.platform },
    };
  });
}
