import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { ZodError } from 'zod';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from './lib/config.ts';
import { AppError } from './lib/errors.ts';
import { initSchema } from './db/client.ts';
import { seedPlatformSettings } from './db/seed.ts';

import { registerSettingsRoutes } from './modules/platformSettings/settings.routes.ts';
import { registerCreatorRoutes } from './modules/creators/creators.routes.ts';
import { registerDiscoveryRoutes } from './modules/discovery/discovery.routes.ts';
import { registerEmailFinderRoutes } from './modules/emailFinder/emailFinder.routes.ts';
import { registerTemplateRoutes } from './modules/templates/templates.routes.ts';
import { registerComposerRoutes } from './modules/composer/composer.routes.ts';
import { registerCampaignRoutes } from './modules/campaigns/campaigns.routes.ts';
import { registerQueueRoutes } from './modules/queue/queue.routes.ts';
import { registerTrackerRoutes } from './modules/tracker/tracker.routes.ts';
import { registerUnsubscribeRoutes } from './modules/unsubscribe/unsubscribe.routes.ts';
import { registerSuppressionRoutes } from './modules/unsubscribe/suppression.routes.ts';

export function buildApp(): FastifyInstance {
  initSchema();
  seedPlatformSettings();

  const app = Fastify({ logger: { transport: undefined, level: 'info' } });

  app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: 'Validation failed', issues: err.issues });
    }
    if (err instanceof AppError) {
      return reply.code(err.statusCode).send({ error: err.message, details: err.details });
    }
    app.log.error(err);
    return reply.code(500).send({ error: 'Internal server error' });
  });

  // System status — drives the Settings page "what's configured" panel.
  app.get('/api/health', async () => ({ ok: true }));
  app.get('/api/status', async () => ({
    youtube: { enabled: config.youtube.enabled },
    resend: {
      enabled: config.resend.enabled,
      fromEmail: config.resend.fromEmail || null,
      hasPostalAddress: config.resend.postalAddress.trim().length > 0,
    },
    publicBaseUrl: config.publicBaseUrl,
  }));

  registerSettingsRoutes(app);
  registerCreatorRoutes(app);
  registerDiscoveryRoutes(app);
  registerEmailFinderRoutes(app);
  registerTemplateRoutes(app);
  registerComposerRoutes(app);
  registerCampaignRoutes(app);
  registerQueueRoutes(app);
  registerTrackerRoutes(app);
  registerUnsubscribeRoutes(app);
  registerSuppressionRoutes(app);

  // Serve the built client (production). In dev, Vite serves on its own port.
  const clientDist = resolve(process.cwd(), '../client/dist');
  if (existsSync(clientDist)) {
    app.register(fastifyStatic, { root: clientDist });
    app.setNotFoundHandler((req, reply) => {
      if (req.method === 'GET' && !req.url.startsWith('/api') && !req.url.startsWith('/u/')) {
        return reply.sendFile('index.html');
      }
      return reply.code(404).send({ error: 'Not found' });
    });
  }

  return app;
}
