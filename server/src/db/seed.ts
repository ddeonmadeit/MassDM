import { db } from './client.ts';

interface PlatformSeed {
  platform: string;
  label: string;
  send_mode: 'auto_email' | 'manual';
  daily_dm_cap: number;
  daily_follow_cap: number | null;
  hourly_cap: number | null;
  tos_notes: string;
}

const PLATFORMS: PlatformSeed[] = [
  {
    platform: 'email',
    label: 'Email (YouTube & general)',
    send_mode: 'auto_email',
    daily_dm_cap: 20,
    daily_follow_cap: null,
    hourly_cap: null,
    tos_notes: [
      '**YouTube has no native DM** — it was removed in 2019. The compliant outreach',
      'channel for creators is **email**, sent to a business address they publish publicly',
      '(their own website / channel description).',
      '',
      '**Sending limits (this app, via Resend):**',
      '- Start at **20/day** and ramp slowly. A brand-new sending domain should be warmed',
      '  up over **4–6 weeks** (start 10–20/day, never more than ~2× the previous day).',
      '- Safe steady-state ceiling: **~40–50/day per inbox**. Scale with more inboxes/domains,',
      '  not by raising one inbox\'s volume.',
      '- Resend free tier caps you at **100 emails/day, 3,000/month, 1 verified domain**.',
      '',
      '**Legal (CAN-SPAM, enforced automatically):** every email includes a real sender',
      'identity, your physical postal address, and a working one-click unsubscribe. Opt-outs',
      'are honored immediately via the suppression list.',
      '',
      '**Not built (by design):** community-post comments and website contact-form blasting.',
      'Both read as spam, are easily removed, and risk your channel. Email only.',
    ].join('\n'),
  },
  {
    platform: 'instagram',
    label: 'Instagram',
    send_mode: 'manual',
    daily_dm_cap: 5,
    daily_follow_cap: 150,
    hourly_cap: 15,
    tos_notes: [
      '**No API for cold DMs.** Instagram\'s Messaging API only lets a business *reply*',
      'within 24h of a user-initiated message (business/creator accounts only). There is no',
      'compliant API path for unsolicited outreach.',
      '',
      '**So this app does not send Instagram DMs.** It composes and personalizes your message,',
      'paces it under a daily cap, and tracks it — **you send it manually in the Instagram app**',
      'and click "Mark as sent". The cap protects *your own* account from over-messaging.',
      '',
      '**Safe volume (2026):** start at **5 DMs/day** to non-followers, scale +10–15%/week toward',
      'a ~40–50/day ceiling. Follows ≤ ~150/day (~10/hr). Exceeding limits triggers 24–48h',
      'action-blocks; repeated cold-spam escalates to 7-day then 30-day messaging restrictions.',
    ].join('\n'),
  },
  {
    platform: 'tiktok',
    label: 'TikTok',
    send_mode: 'manual',
    daily_dm_cap: 10,
    daily_follow_cap: 200,
    hourly_cap: 10,
    tos_notes: [
      '**No API for cold DMs.** TikTok\'s developer APIs (Display, Content Posting, Research)',
      'expose no general DM send/receive. The Research API is academic-only; Shop seller',
      'messaging is gated and off-scope.',
      '',
      '**So this app does not send TikTok DMs.** Same flow as Instagram: it composes, paces, and',
      'tracks — **you send manually in the TikTok app** and mark it sent.',
      '',
      '**Safe volume (2026):** new accounts **10–20 DMs/day**; established (30+ days) **40–60/day**.',
      'You can send only **one** message-request to a non-follower until they accept. Space sends',
      '(~5–10/hr). Follows ≤ ~200/day.',
    ].join('\n'),
  },
];

export function seedPlatformSettings(): void {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO platform_settings
      (platform, label, send_mode, daily_dm_cap, daily_follow_cap, hourly_cap, tos_notes)
    VALUES (@platform, @label, @send_mode, @daily_dm_cap, @daily_follow_cap, @hourly_cap, @tos_notes)
  `);
  const tx = db.transaction((rows: PlatformSeed[]) => {
    for (const row of rows) insert.run(row);
  });
  tx(PLATFORMS);
}
