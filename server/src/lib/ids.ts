import { customAlphabet, nanoid } from 'nanoid';

/** URL-safe, collision-resistant id for table primary keys. */
export const newId = (): string => nanoid(16);

/** Longer, unguessable token for unsubscribe links. */
export const newToken = (): string => nanoid(32);

/** Short numeric-ish code where a human-friendly id helps (unused fallback). */
export const shortCode = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 8);
