import type { FastifyInstance } from 'fastify';
import { addSuppression, resolveUnsubToken } from './suppression.service.ts';
import { logEvent } from '../tracker/tracker.service.ts';

function page(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body{font-family:system-ui,sans-serif;max-width:34rem;margin:4rem auto;padding:0 1.5rem;color:#1a1a1a}
  .card{border:1px solid #e2e2e2;border-radius:12px;padding:2rem}
  button{background:#1a1a1a;color:#fff;border:0;border-radius:8px;padding:.7rem 1.2rem;font-size:1rem;cursor:pointer}
  .muted{color:#666;font-size:.9rem}
</style></head><body><div class="card">${body}</div></body></html>`;
}

export function registerUnsubscribeRoutes(app: FastifyInstance): void {
  // GET never mutates — email link-scanners hit GET and must not opt people out.
  app.get('/u/:token', async (req, reply) => {
    const { token } = req.params as { token: string };
    const record = resolveUnsubToken(token);
    reply.type('text/html');
    if (!record) {
      return page('Unsubscribe', '<h2>Link not recognized</h2><p class="muted">This unsubscribe link is invalid or expired.</p>');
    }
    return page(
      'Unsubscribe',
      `<h2>Unsubscribe</h2>
       <p>Confirm you no longer want to receive partnership outreach at <strong>${record.email}</strong>.</p>
       <form method="POST" action="/u/${token}"><button type="submit">Unsubscribe me</button></form>
       <p class="muted">You will be added to our do-not-contact list immediately.</p>`,
    );
  });

  // POST performs the actual opt-out.
  app.post('/u/:token', async (req, reply) => {
    const { token } = req.params as { token: string };
    const record = resolveUnsubToken(token);
    reply.type('text/html');
    if (!record) {
      return page('Unsubscribe', '<h2>Link not recognized</h2>');
    }
    addSuppression({ email: record.email, creatorId: record.creator_id, reason: 'unsubscribed' });
    if (record.creator_id) {
      logEvent({
        creatorId: record.creator_id,
        platform: 'email',
        event: 'unsubscribed',
        note: 'Opted out via email link.',
      });
    }
    return page(
      'Unsubscribed',
      `<h2>You're unsubscribed</h2><p>${record.email} will not receive further outreach.</p>`,
    );
  });
}
