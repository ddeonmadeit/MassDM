import { extractEmails, guessWebsite } from '../../lib/extract.ts';
import { getCreator, updateCreator } from '../creators/creators.service.ts';
import { findEmailOnSite } from './emailScraper.ts';

export interface ResolveResult {
  creatorId: string;
  email: string | null;
  email_source: string | null;
  email_status: 'found' | 'not_found';
  detail: string;
}

function descriptionOf(rawMeta: string | null): string {
  if (!rawMeta) return '';
  try {
    const parsed = JSON.parse(rawMeta);
    return typeof parsed?.description === 'string' ? parsed.description : '';
  } catch {
    return '';
  }
}

/**
 * Resolve a creator's public business email:
 *   1. an email plainly written in their channel/profile description, else
 *   2. an email published on their own linked website.
 * Never guesses. Persists the outcome to the creator row.
 */
export async function resolveCreatorEmail(creatorId: string): Promise<ResolveResult> {
  const creator = getCreator(creatorId);
  const description = descriptionOf(creator.raw_meta);

  // 1) Email directly in the description text.
  const inDescription = extractEmails(description);
  if (inDescription.length > 0) {
    updateCreator(creatorId, {
      business_email: inDescription[0],
      email_source: 'channel_description',
      email_status: 'found',
    });
    return {
      creatorId,
      email: inDescription[0]!,
      email_source: 'channel_description',
      email_status: 'found',
      detail: 'Found in profile description.',
    };
  }

  // 2) Email on their own website.
  const site = creator.website_url ?? guessWebsite(description);
  if (creator.website_url == null && site) {
    updateCreator(creatorId, { website_url: site });
  }
  const result = await findEmailOnSite(site);

  if (result.status === 'found' && result.email) {
    updateCreator(creatorId, {
      business_email: result.email,
      email_source: 'site',
      email_status: 'found',
    });
    return {
      creatorId,
      email: result.email,
      email_source: 'site',
      email_status: 'found',
      detail: `Found on ${result.pagesChecked[result.pagesChecked.length - 1] ?? 'site'}.`,
    };
  }

  updateCreator(creatorId, { email_status: 'not_found' });
  const detail =
    result.status === 'no_site'
      ? 'No website to check — skipped (no address guessing).'
      : result.note ?? 'No published email found — skipped.';
  return { creatorId, email: null, email_source: null, email_status: 'not_found', detail };
}
