import * as cheerio from 'cheerio';
import { extractEmails } from '../../lib/extract.ts';
import { isAllowedByRobots, USER_AGENT } from './robots.ts';

export interface EmailFindResult {
  status: 'found' | 'not_found' | 'no_site' | 'blocked';
  email: string | null;
  source: 'site' | 'channel_description' | null;
  pagesChecked: string[];
  note?: string;
}

const FETCH_TIMEOUT_MS = 10_000;
const POLITE_DELAY_MS = 1500;

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': USER_AGENT, accept: 'text/html' },
      redirect: 'follow',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('text/html')) return null;
    return await res.text();
  } catch {
    return null;
  }
}

/** Parse mailto: links first (most reliable), then plainly published text. */
function emailsFromHtml(html: string): string[] {
  const $ = cheerio.load(html);
  const fromMailto: string[] = [];
  $('a[href^="mailto:"]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    const addr = href.replace(/^mailto:/i, '').split('?')[0]?.trim();
    if (addr) fromMailto.push(addr);
  });
  const text = $('body').text();
  const ordered = [...extractEmails(fromMailto.join(' ')), ...extractEmails(text)];
  return [...new Set(ordered)];
}

/** Candidate pages on the creator's own site, in priority order. */
function candidatePages(siteUrl: string): string[] {
  const base = new URL(siteUrl);
  const origin = base.origin;
  return [...new Set([siteUrl, `${origin}/contact`, `${origin}/about`, `${origin}/contact-us`])];
}

/**
 * Find a publicly-published business email on a creator's OWN website.
 * Never guesses/permutates an address. Honors robots.txt and throttles requests.
 */
export async function findEmailOnSite(siteUrl: string | null): Promise<EmailFindResult> {
  if (!siteUrl) {
    return { status: 'no_site', email: null, source: null, pagesChecked: [] };
  }

  const pagesChecked: string[] = [];
  let sawAnyPage = false;

  for (const page of candidatePages(siteUrl)) {
    if (!(await isAllowedByRobots(page))) continue;
    const html = await fetchHtml(page);
    if (html == null) {
      await delay(POLITE_DELAY_MS);
      continue;
    }
    sawAnyPage = true;
    pagesChecked.push(page);
    const emails = emailsFromHtml(html);
    if (emails.length > 0) {
      return { status: 'found', email: emails[0]!, source: 'site', pagesChecked };
    }
    await delay(POLITE_DELAY_MS);
  }

  if (!sawAnyPage) {
    return {
      status: 'blocked',
      email: null,
      source: null,
      pagesChecked,
      note: 'Site unreachable or disallowed by robots.txt.',
    };
  }
  return {
    status: 'not_found',
    email: null,
    source: null,
    pagesChecked,
    note: 'No published email found. Not guessing — creator skipped for email.',
  };
}
