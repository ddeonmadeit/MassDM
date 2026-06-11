import robotsParser from 'robots-parser';

export const USER_AGENT =
  'CreatorOutreachCRM/0.1 (compliant outreach research; respects robots.txt)';

interface CachedRobots {
  isAllowed: (url: string, ua: string) => boolean | undefined;
  fetchedAt: number;
}

const cache = new Map<string, CachedRobots>();
const TTL_MS = 60 * 60 * 1000; // 1 hour

async function loadRobots(origin: string): Promise<CachedRobots> {
  const cached = cache.get(origin);
  if (cached && Date.now() - cached.fetchedAt < TTL_MS) return cached;

  const robotsUrl = `${origin}/robots.txt`;
  let body = '';
  try {
    const res = await fetch(robotsUrl, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    // Missing/!ok robots.txt → treat as "allow all" (standard behavior).
    if (res.ok) body = await res.text();
  } catch {
    body = '';
  }
  const parser = robotsParser(robotsUrl, body);
  const entry: CachedRobots = {
    isAllowed: (url, ua) => parser.isAllowed(url, ua),
    fetchedAt: Date.now(),
  };
  cache.set(origin, entry);
  return entry;
}

/** True if `url` may be fetched per the host's robots.txt (default allow). */
export async function isAllowedByRobots(url: string): Promise<boolean> {
  try {
    const origin = new URL(url).origin;
    const robots = await loadRobots(origin);
    const allowed = robots.isAllowed(url, USER_AGENT);
    return allowed !== false; // undefined (no rule) => allowed
  } catch {
    return false;
  }
}
