import { render, type TokenContext } from './tokens.ts';
import type { Creator, Template } from '../../types/models.ts';

const PLATFORM_LABEL: Record<string, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  tiktok: 'TikTok',
};

function firstNiche(creator: Creator): string | null {
  try {
    const tags = JSON.parse(creator.niche_tags) as string[];
    return tags[0] ?? null;
  } catch {
    return null;
  }
}

function recentVideoOf(creator: Creator): string | null {
  if (!creator.raw_meta) return null;
  try {
    const meta = JSON.parse(creator.raw_meta);
    return typeof meta?.recent_video === 'string' ? meta.recent_video : null;
  } catch {
    return null;
  }
}

export function buildContext(creator: Creator): TokenContext {
  return {
    creator_name: creator.display_name ?? creator.handle ?? 'there',
    platform: PLATFORM_LABEL[creator.platform] ?? creator.platform,
    niche: firstNiche(creator),
    recent_video: recentVideoOf(creator),
  };
}

export interface RenderedMessage {
  subject: string | null;
  body: string;
  missing: string[];
}

export function renderForCreator(template: Template, creator: Creator): RenderedMessage {
  const ctx = buildContext(creator);
  const body = render(template.body, ctx);
  const subject = template.subject ? render(template.subject, ctx) : null;
  const missing = [...new Set([...(subject?.missing ?? []), ...body.missing])];
  return {
    subject: subject?.text ?? null,
    body: body.text,
    missing,
  };
}
