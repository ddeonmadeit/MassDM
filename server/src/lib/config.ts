import 'dotenv/config';

function present(v: string | undefined): boolean {
  return typeof v === 'string' && v.trim().length > 0;
}

const port = Number(process.env.PORT ?? 4000);

export const config = {
  port,
  host: process.env.HOST ?? '127.0.0.1',
  databasePath: process.env.DATABASE_PATH ?? './data/outreach.sqlite',
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? `http://127.0.0.1:${port}`,

  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY ?? '',
    enabled: present(process.env.YOUTUBE_API_KEY),
    /** YouTube Data API v3 default daily quota (units). */
    dailyQuota: 10_000,
  },

  resend: {
    apiKey: process.env.RESEND_API_KEY ?? '',
    fromEmail: process.env.FROM_EMAIL ?? '',
    fromName: process.env.FROM_NAME ?? '',
    replyTo: process.env.REPLY_TO_EMAIL ?? process.env.FROM_EMAIL ?? '',
    postalAddress: process.env.SENDER_POSTAL_ADDRESS ?? '',
    enabled: present(process.env.RESEND_API_KEY) && present(process.env.FROM_EMAIL),
  },
} as const;

export type AppConfig = typeof config;
