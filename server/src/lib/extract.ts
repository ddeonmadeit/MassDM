const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const URL_RE = /\bhttps?:\/\/[^\s<>"')]+/gi;

// Addresses that are almost never a real outreach contact.
const EMAIL_BLOCKLIST = /(no-?reply|do-?not-?reply|example\.com|sentry|wixpress)/i;

export function extractEmails(text: string | null | undefined): string[] {
  if (!text) return [];
  const found = text.match(EMAIL_RE) ?? [];
  const cleaned = found
    .map((e) => e.trim().toLowerCase().replace(/[.,;:]+$/, ''))
    .filter((e) => !EMAIL_BLOCKLIST.test(e));
  return [...new Set(cleaned)];
}

export function extractUrls(text: string | null | undefined): string[] {
  if (!text) return [];
  const found = text.match(URL_RE) ?? [];
  const cleaned = found.map((u) => u.replace(/[.,);]+$/, ''));
  return [...new Set(cleaned)];
}

/** Best-guess a creator's own website from free text (skips social platforms). */
export function guessWebsite(text: string | null | undefined): string | null {
  const social = /(youtube\.com|youtu\.be|instagram\.com|tiktok\.com|twitter\.com|x\.com|facebook\.com|linktr\.ee|t\.me|discord\.|patreon\.com|twitch\.tv)/i;
  for (const url of extractUrls(text)) {
    if (!social.test(url)) return url;
  }
  return null;
}
