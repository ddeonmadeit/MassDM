import { buildApp } from './app.ts';
import { config } from './lib/config.ts';
import { startWorker, stopWorker } from './modules/queue/worker.ts';

const app = buildApp();

async function main(): Promise<void> {
  try {
    await app.listen({ port: config.port, host: config.host });
    startWorker(app.log);
    app.log.info(`Creator Outreach CRM API on http://${config.host}:${config.port}`);
    if (!config.youtube.enabled) app.log.warn('YouTube discovery disabled (no YOUTUBE_API_KEY)');
    if (!config.resend.enabled) app.log.warn('Email sending disabled (no RESEND_API_KEY / FROM_EMAIL)');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    stopWorker();
    await app.close();
    process.exit(0);
  });
}

main();
