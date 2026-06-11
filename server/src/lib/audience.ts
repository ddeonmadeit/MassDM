import type { AudienceBand } from '../types/models.ts';

/** Subscriber thresholds for "medium-to-large" targeting. */
export const AUDIENCE_THRESHOLDS = {
  mediumMin: 50_000,
  largeMin: 500_000,
} as const;

export function bandFor(subscriberCount: number | null | undefined): AudienceBand | null {
  if (subscriberCount == null) return null;
  if (subscriberCount >= AUDIENCE_THRESHOLDS.largeMin) return 'large';
  if (subscriberCount >= AUDIENCE_THRESHOLDS.mediumMin) return 'medium';
  return 'small';
}
