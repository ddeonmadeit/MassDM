/** Today's date as YYYY-MM-DD in a given IANA timezone. */
export function dateIn(timeZone: string, when: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(when);
}

/** Pacific date — matches YouTube's quota reset (midnight PT). */
export const pacificDate = (when?: Date): string => dateIn('America/Los_Angeles', when);

/** Local server date — used for per-platform send counters. */
export const localDate = (when?: Date): string =>
  dateIn(Intl.DateTimeFormat().resolvedOptions().timeZone, when);

export const nowIso = (): string => new Date().toISOString();
