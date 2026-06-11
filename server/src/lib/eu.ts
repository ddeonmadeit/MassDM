/** EU/EEA + UK + CH ISO-3166 alpha-2 codes — drives stricter opt-out handling. */
const EU_CODES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES',
  'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
]);

export function isEuCountry(code: string | null | undefined): boolean {
  return code ? EU_CODES.has(code.toUpperCase()) : false;
}
