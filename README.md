# Creator Outreach CRM & Campaign Manager

A local, compliance-first tool for running B2B partnership outreach to medium-to-large
content creators on **YouTube, Instagram, and TikTok** — built for offering a service
(e.g. an AI lead-scraping tool) to creators in entrepreneurship, sales, business, and
AI niches.

It does discovery, personalization, queuing, pacing, and tracking. **You review and
approve every message before it sends.** Nothing is mass-automated, and nothing tries to
evade platform spam detection — that approach gets accounts blocked and can't be made
safe. This tool instead uses the channels that actually work and stay within the rules.

## How outreach actually works per platform

| Platform | Channel | Sending |
|---|---|---|
| **YouTube** | Email (no DMs exist) sent via Resend to a publicly-published business email | **Automatic** after you approve, paced under a daily cap |
| **Instagram** | Manual DM (no cold-DM API exists) | App **composes & tracks**; you send in the app and "Mark as sent" |
| **TikTok** | Manual DM (no cold-DM API exists) | Same as Instagram |

Built-in compliance: per-message approval, conservative daily caps, jittered send pacing,
CAN-SPAM email footer (sender identity + physical address + working unsubscribe),
**POST-only** unsubscribe handling, and a suppression list checked before every send.
The email finder only reads emails creators publish on their own site/description — it
**never guesses addresses** and honors `robots.txt`.

## Stack

- **Frontend:** React + Vite + TypeScript, TanStack Query
- **Backend:** Node + TypeScript + Fastify
- **Storage:** SQLite (`better-sqlite3`), schema applied on boot — zero config
- **Email:** Resend · **Discovery:** YouTube Data API v3

## Setup

### Local

```bash
npm install                 # installs both workspaces
cp .env.example server/.env # then fill in your keys (optional to start)
npm run dev                 # server on :4000, client on :5173
```

Open **http://127.0.0.1:5173**. The app runs without any keys; discovery and email
sending turn on once their keys are present (see the in-app **Settings** page).

### Railway (cloud deployment)

1. **Push this repo to GitHub** (already done if you're reading this there).
2. **Create a new Railway project** → "Deploy from GitHub repo" → select this repo.
   Railway auto-detects `railway.toml` and will run `npm ci && npm run build` then
   `npm run start`.
3. **Add a Volume** in the Railway service settings:
   - Mount path: `/data`
   - This is where SQLite stores your data between deploys. Without it, your database
     resets on every deploy.
4. **Add environment variables** in the Railway service → Variables tab:

   | Variable | Value |
   |---|---|
   | `HOST` | `0.0.0.0` |
   | `DATABASE_PATH` | `/data/outreach.sqlite` |
   | `PUBLIC_BASE_URL` | `https://<your-app>.up.railway.app` (from Railway's "Domains" tab) |
   | `YOUTUBE_API_KEY` | your Google API key |
   | `RESEND_API_KEY` | your Resend API key |
   | `FROM_EMAIL` | verified sender on your Resend domain |
   | `FROM_NAME` | display name for outbound emails |
   | `REPLY_TO_EMAIL` | where replies land |
   | `SENDER_POSTAL_ADDRESS` | required by CAN-SPAM |

   > `PORT` is set automatically by Railway — do not override it.

5. **Trigger a deploy** (Railway deploys automatically on push, or hit "Deploy" manually).
6. Open your Railway-assigned URL. The app loads; the Settings page confirms which
   integrations are active.

### Keys (one-time, in `server/.env`)

- `YOUTUBE_API_KEY` — free from Google Cloud Console ("YouTube Data API v3"). Enables
  creator discovery.
- `RESEND_API_KEY` + `FROM_EMAIL` — create a Resend key and verify your sending domain
  (SPF/DKIM). Enables automatic email sending.
- `SENDER_POSTAL_ADDRESS` — legally required in commercial email (CAN-SPAM).

## Typical workflow

1. **Discovery** — search a niche on YouTube (or add Instagram/TikTok creators by hand).
2. **Find emails** — for YouTube creators, the email finder pulls a published business
   email from their own site/description (creators without one are skipped).
3. **Message Composer** — write a template with `{creator_name}`, `{platform}`, `{niche}`,
   `{recent_video}` tokens; preview against a real creator.
4. **Campaign** — create one, then add creators to it from Discovery to generate messages.
5. **Send Queue** — review each message, approve it. Emails send automatically at a safe
   pace; Instagram/TikTok DMs you copy, send in-app, and mark sent.
6. **Contact Tracker** — log replies and outcomes (replied / interested / not interested).

## Scripts

- `npm run dev` — run server + client in watch mode
- `npm run build` — build the client (`client/dist`); the server serves it in production
- `npm run start` — run the server (serves the built client if present)
- `npm run typecheck` — typecheck both workspaces

## Honest limitations

- **Instagram & TikTok cannot be sent via API** — you send manually; the caps protect your
  own accounts from over-messaging.
- **YouTube email coverage is partial** — only creators who publish an email publicly are
  reachable; the rest are skipped by design.
- **YouTube quota** (`search.list` costs 100 of 10,000 daily units) limits searches per
  day; results are cached so re-browsing is free.
- **Cold email needs domain warmup** — start low (default 20/day) and ramp over weeks.
