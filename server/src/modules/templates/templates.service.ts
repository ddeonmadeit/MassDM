import { db } from '../../db/client.ts';
import { newId } from '../../lib/ids.ts';
import { notFound } from '../../lib/errors.ts';
import { assertValidTokens } from '../composer/tokens.ts';
import type { Template } from '../../types/models.ts';

export function listTemplates(): Template[] {
  return db.prepare('SELECT * FROM templates ORDER BY updated_at DESC').all() as Template[];
}

export function getTemplate(id: string): Template {
  const row = db.prepare('SELECT * FROM templates WHERE id = ?').get(id) as Template | undefined;
  if (!row) throw notFound('Template not found');
  return row;
}

export interface TemplateInput {
  name: string;
  platform?: string | null;
  subject?: string | null;
  body: string;
}

function requiredTokensFor(input: TemplateInput): string[] {
  const tokens = new Set<string>();
  if (input.subject) assertValidTokens(input.subject).forEach((t) => tokens.add(t));
  assertValidTokens(input.body).forEach((t) => tokens.add(t));
  return [...tokens];
}

export function createTemplate(input: TemplateInput): Template {
  const required = requiredTokensFor(input);
  const id = newId();
  db.prepare(
    `INSERT INTO templates (id, name, platform, subject, body, required_tokens)
     VALUES (@id, @name, @platform, @subject, @body, @required_tokens)`,
  ).run({
    id,
    name: input.name,
    platform: input.platform ?? null,
    subject: input.subject ?? null,
    body: input.body,
    required_tokens: JSON.stringify(required),
  });
  return getTemplate(id);
}

export function updateTemplate(id: string, input: TemplateInput): Template {
  getTemplate(id);
  const required = requiredTokensFor(input);
  db.prepare(
    `UPDATE templates SET name = @name, platform = @platform, subject = @subject,
       body = @body, required_tokens = @required_tokens, updated_at = datetime('now')
     WHERE id = @id`,
  ).run({
    id,
    name: input.name,
    platform: input.platform ?? null,
    subject: input.subject ?? null,
    body: input.body,
    required_tokens: JSON.stringify(required),
  });
  return getTemplate(id);
}

export function deleteTemplate(id: string): void {
  const res = db.prepare('DELETE FROM templates WHERE id = ?').run(id);
  if (res.changes === 0) throw notFound('Template not found');
}
