# Ask

Ask is a simple anonymous questions website. You create one link, share
it anywhere, and people can send you honest questions without showing
their name. Only you can read your messages.

Ask is its own product. It does not copy any other app's name, logo, or
branding.

## What v1 does

- Home page that explains Ask in plain words, with a button to create
  your link.
- Sign up and sign in with email and password (Supabase Auth).
- Claim a unique username. Your link is `/u/<username>`.
- Public send page at `/u/<username>`: anyone can send an anonymous
  message, no login needed. Max 500 characters, one big Send button,
  and a thank-you screen after sending.
- Inbox for the owner only: newest first, mark read, delete, copy your
  link, share to WhatsApp, and copy your link for Instagram.
- Reply then Share card: open a message, reply to it, then share the
  reply as a clean 1080x1350 PNG card for Instagram, WhatsApp, or
  Facebook. The card is drawn in the browser, no server needed.
- Safety: 1 message per 30 seconds per browser, a small bad-word block
  list, and delete on every message. Senders never give a name, phone
  number, or email.

## Tech

React + Vite + TypeScript (strict) + Tailwind + Supabase + Vercel.
Free tier only. Feature-based folders under `src/features/`.

## Deploy, step by step

Do these in order. Nothing here needs a paid plan.

### 1. Create a free Supabase project

- Go to supabase.com and create a new project (free plan).
- Wait until the project is ready.
- In the project, go to Authentication, then Providers, then Email.
  Turn OFF "Confirm email". If you leave it on, new accounts must click
  a link in their email before they can sign in, and v1 will show them a
  "check your email" message instead of signing them in straight away.

### 2. Run the migration SQL in the Supabase SQL Editor

- In Supabase, open the SQL Editor.
- Open the file `supabase/migrations/0001_ask.sql` from this repo.
- Paste the whole file into the SQL Editor and press Run.
- Then do the same with `supabase/migrations/0002_ask_reply.sql`.
  It adds the reply column to messages. If you already ran 0001
  before, run 0002 on its own. It is safe to run again.
- Together they create the `profiles` and `messages` tables, the
  indexes, and the Row Level Security rules. The reply is owner-only:
  only the owner can save or read a reply, under the existing
  messages_update_own and messages_select_own rules.
- It is safe to run the file again. Every policy is dropped before it is
  created, so a second run does not fail.

### 3. Create a Vercel project named ask

- Go to vercel.com and create a new project.
- Import this repo (or upload the code) and name the project `ask`.
- If Vercel says the name `ask` is taken, pick the closest free name
  (for example `ask-app`). The site address will change, but the app
  itself works the same.

### 4. Set the two environment variables in Vercel

- In the Vercel project, go to Settings, then Environment Variables.
- Add `VITE_SUPABASE_URL` with your Supabase project URL.
  Find it in Supabase under Project Settings, then API.
- Add `VITE_SUPABASE_ANON_KEY` with your Supabase anon publishable key.
  Find it in the same place. Use the anon key only. Never use the
  service-role key. It must never go into the code or into Vercel.
- Tick both Production and Preview for each variable, then save.

### 5. Deploy

- Press Deploy in Vercel.
- Wait until the deployment shows Ready.

### 6. Test sending from another phone

- On your phone, sign up on the live site and claim a username.
- Copy your link from the inbox page.
- On a second phone (or ask a friend), open the link and send a test
  message. No login is needed to send.
- Back on your phone, open your inbox. The test message should be there,
  newest first. Try Mark read and Delete.

## Run it on your own computer

```bash
cp .env.example .env
# Edit .env and put in your own VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

## Rate limit and safety, in plain words

- Public send page: 1 message per 30 seconds per browser. The limit is
  enforced in the browser (see `src/lib/rateLimit.ts`) and the message
  length is enforced in the database (max 500 characters).
- A small bad-word list blocks obvious abuse words before sending
  (see `src/lib/badWords.ts`).
- Every Supabase call has an 8 second timeout, so a slow network shows
  an error instead of hanging the page (see `src/lib/supabase.ts`).

## System design checklist (v1)

- Index on searched columns: added now. `profiles.username` and
  `messages(profile_id, created_at desc)` are both indexed.
- Rate limit on the public send endpoint: client-side only in v1
  (1 per 30 seconds per browser). Server-side limit: still missing.
  It needs a Supabase Edge Function, which is a v2 job.
- Timeout on outside calls: added now. All Supabase calls time out
  after 8 seconds.
- Idempotency (double tap sends once): partly done. The Send button is
  disabled while a send is in flight, but there is no server-side
  send key yet. A `send_key` column on `messages` is a v2 job.
- Server-side bad-word filtering: still missing. The block list is
  client-side only in v1. Anyone who opens the browser tools can skip
  it. A server check is a v2 job.
- Real monitoring (errors, speed, uptime): still missing. Vercel and
  Supabase dashboards cover the basics for now; no alert is set up yet.
- Live verification: still untested. This build was checked locally
  only (`npm install`, `npm run build`, TypeScript check). The live
  site, the live send flow, and the live inbox still need Mustapha to
  deploy and test on a real phone, as in step 6 above.
- Large scale items (read replicas, sharding, queues, search index):
  not needed at v1 size. Deferred until traffic demands one.

## Files

- `src/features/home/` home page
- `src/features/auth/` sign up and sign in
- `src/features/username/` claim a username
- `src/features/send/` public anonymous send page
- `src/features/inbox/` owner inbox
- `src/components/` shared header
- `src/lib/` Supabase client, username rules, bad-word list, rate limit
- `supabase/migrations/0001_ask.sql` database tables, indexes, RLS
- `supabase/migrations/0002_ask_reply.sql` reply column on messages
- `src/lib/shareCard.ts` draws the 1080x1350 share card on a canvas
- `vercel.json` single-page app rewrite so `/u/<username>` loads
