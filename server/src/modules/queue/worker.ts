import type { FastifyBaseLogger } from 'fastify';
import { db } from '../../db/client.ts';
import { config } from '../../lib/config.ts';
import { nowIso } from '../../lib/dates.ts';
import { capStatus, incrementSent } from './rateLimiter.ts';
import { sendCampaignEmail } from '../sender/sender.service.ts';
import { isSuppressed } from '../unsubscribe/suppression.service.ts';
import { logEvent } from '../tracker/tracker.service.ts';
import type { Message } from '../../types/models.ts';

const TICK_BASE_MS = 45_000;
const TICK_JITTER_MS = 30_000;

let timer: NodeJS.Timeout | null = null;
let running = false;

/** Pick the next approved email that is due to send. */
function nextDueEmail(): Message | undefined {
  return db
    .prepare(
      `SELECT * FROM messages
        WHERE status = 'approved' AND channel = 'email'
          AND (scheduled_for IS NULL OR scheduled_for <= @now)
        ORDER BY approved_at ASC, created_at ASC
        LIMIT 1`,
    )
    .get({ now: nowIso() }) as Message | undefined;
}

function markSent(message: Message, resendId: string): void {
  db.prepare(
    `UPDATE messages SET status = 'sent', sent_at = datetime('now'),
       resend_message_id = ?, error = NULL, updated_at = datetime('now') WHERE id = ?`,
  ).run(resendId, message.id);
  incrementSent('email');
  logEvent({
    creatorId: message.creator_id,
    messageId: message.id,
    platform: 'email',
    event: 'sent',
  });
}

function markFailed(message: Message, error: string): void {
  db.prepare(
    `UPDATE messages SET status = 'failed', error = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(error, message.id);
}

async function tick(log: FastifyBaseLogger): Promise<void> {
  if (running || !config.resend.enabled) return;
  running = true;
  try {
    const cap = capStatus('email');
    if (!cap.allowed) return; // daily email cap reached

    const message = nextDueEmail();
    if (!message) return;

    // Re-check suppression at send time.
    if (isSuppressed(message.to_email)) {
      db.prepare(
        `UPDATE messages SET status = 'skipped', error = 'recipient suppressed',
           updated_at = datetime('now') WHERE id = ?`,
      ).run(message.id);
      return;
    }

    try {
      const { id } = await sendCampaignEmail(message);
      markSent(message, id);
      log.info({ to: message.to_email, msg: message.id }, 'outreach email sent');
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'send failed';
      markFailed(message, reason);
      log.error({ msg: message.id, reason }, 'outreach email failed');
    }
  } finally {
    running = false;
  }
}

/** Start the in-process send loop with jittered spacing (human-like pacing). */
export function startWorker(log: FastifyBaseLogger): void {
  const schedule = () => {
    const delay = TICK_BASE_MS + Math.floor(Math.random() * TICK_JITTER_MS);
    timer = setTimeout(async () => {
      await tick(log).catch((e) => log.error(e, 'worker tick error'));
      schedule();
    }, delay);
  };
  schedule();
  log.info('send worker started');
}

export function stopWorker(): void {
  if (timer) clearTimeout(timer);
  timer = null;
}
