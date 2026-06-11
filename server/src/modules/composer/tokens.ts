import { badRequest } from '../../lib/errors.ts';

/** Personalization tokens the composer understands. */
export const ALLOWED_TOKENS = ['creator_name', 'platform', 'niche', 'recent_video'] as const;
export type Token = (typeof ALLOWED_TOKENS)[number];

const TOKEN_RE = /\{([a-z_]+)\}/g;

/** All `{token}` names used in a piece of text. */
export function extractTokens(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(TOKEN_RE)) found.add(m[1]!);
  return [...found];
}

/** Throw if a template uses a token we don't support. */
export function assertValidTokens(text: string): string[] {
  const used = extractTokens(text);
  const unknown = used.filter((t) => !ALLOWED_TOKENS.includes(t as Token));
  if (unknown.length > 0) {
    throw badRequest(
      `Unknown personalization token(s): ${unknown.map((t) => `{${t}}`).join(', ')}. ` +
        `Allowed: ${ALLOWED_TOKENS.map((t) => `{${t}}`).join(', ')}.`,
    );
  }
  return used;
}

export type TokenContext = Partial<Record<Token, string | null | undefined>>;

export interface RenderResult {
  text: string;
  missing: string[]; // required tokens with no value
}

/**
 * Substitute tokens. Returns which required tokens had no value so callers can
 * refuse to send a half-personalized message (no "{recent_video}" leaking out).
 */
export function render(text: string, ctx: TokenContext): RenderResult {
  const missing: string[] = [];
  const out = text.replace(TOKEN_RE, (_full, name: string) => {
    const value = ctx[name as Token];
    if (value == null || value === '') {
      missing.push(name);
      return `{${name}}`;
    }
    return String(value);
  });
  return { text: out, missing: [...new Set(missing)] };
}
