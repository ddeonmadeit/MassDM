import { db } from '../../db/client.ts';
import { newId } from '../../lib/ids.ts';
import type { ContactEvent } from '../../types/models.ts';

export interface LogEventInput {
  creatorId: string;
  messageId?: string | null;
  platform: string;
  event: ContactEvent;
  note?: string | null;
}

export function logEvent(input: LogEventInput): void {
  db.prepare(
    `INSERT INTO contact_log (id, creator_id, message_id, platform, event, note)
     VALUES (@id, @creator_id, @message_id, @platform, @event, @note)`,
  ).run({
    id: newId(),
    creator_id: input.creatorId,
    message_id: input.messageId ?? null,
    platform: input.platform,
    event: input.event,
    note: input.note ?? null,
  });
}

export function listContactLog(creatorId?: string) {
  if (creatorId) {
    return db
      .prepare('SELECT * FROM contact_log WHERE creator_id = ? ORDER BY occurred_at DESC')
      .all(creatorId);
  }
  return db.prepare('SELECT * FROM contact_log ORDER BY occurred_at DESC LIMIT 500').all();
}

/** Counts for the tracker dashboard, derived from the latest event per creator. */
export function trackerOverview() {
  const byEvent = db
    .prepare('SELECT event, COUNT(*) AS n FROM contact_log GROUP BY event')
    .all() as Array<{ event: string; n: number }>;

  const contacted = db
    .prepare('SELECT COUNT(DISTINCT creator_id) AS n FROM contact_log')
    .get() as { n: number };

  return {
    contacted: contacted.n,
    byEvent: Object.fromEntries(byEvent.map((r) => [r.event, r.n])),
  };
}
