import { db } from '../../db/client.ts';
import { newId, newToken } from '../../lib/ids.ts';

export function isSuppressed(email: string | null | undefined): boolean {
  if (!email) return false;
  const row = db
    .prepare('SELECT 1 FROM suppression_list WHERE email = ?')
    .get(email.toLowerCase());
  return !!row;
}

export interface AddSuppressionInput {
  email: string;
  creatorId?: string | null;
  reason: 'unsubscribed' | 'bounced' | 'manual' | 'complaint';
}

export function addSuppression(input: AddSuppressionInput): void {
  db.prepare(
    `INSERT INTO suppression_list (id, email, creator_id, reason)
     VALUES (@id, @email, @creator_id, @reason)
     ON CONFLICT(email) DO UPDATE SET reason = excluded.reason`,
  ).run({
    id: newId(),
    email: input.email.toLowerCase(),
    creator_id: input.creatorId ?? null,
    reason: input.reason,
  });
}

export function listSuppression() {
  return db.prepare('SELECT * FROM suppression_list ORDER BY created_at DESC').all();
}

/** Mint an unsubscribe token tied to a recipient, embedded in outgoing email. */
export function createUnsubToken(email: string, creatorId: string | null): string {
  const token = newToken();
  db.prepare(
    `INSERT INTO unsubscribe_tokens (token, email, creator_id) VALUES (?, ?, ?)`,
  ).run(token, email.toLowerCase(), creatorId);
  return token;
}

export function resolveUnsubToken(
  token: string,
): { email: string; creator_id: string | null } | undefined {
  return db
    .prepare('SELECT email, creator_id FROM unsubscribe_tokens WHERE token = ?')
    .get(token) as { email: string; creator_id: string | null } | undefined;
}
