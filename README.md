# Ask

Ask is a simple anonymous questions website. You create one link, share
it anywhere, and people can send you honest questions without showing
their name. Only you can read your messages.

Ask is its own product. It does not copy any other app's name, logo, or
branding.

Ask uses Firebase. Mustapha already has two projects on his old
database provider (Qovu and Sparks), which is the free limit, so Ask
runs on a separate free Firebase project instead.

## What v1 does

- Home page that explains Ask in plain words, with a button to create
  your link.
- Sign up and sign in with email and password (Firebase Auth).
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

React + Vite + TypeScript (strict) + Tailwind + Firebase (Auth +
Cloud Firestore) + Vercel. Free tier only. Feature-based folders
under `src/features/`.

Data lives in two Firestore collections:

- `profiles`: one document per user, document id is the Firebase Auth
  uid. Fields: `username` (unique, 3 to 20 letters, numbers, or
  underscore) and `createdAt`.
- `messages`: one document per anonymous message. Fields: `profileId`
  (the owner uid), `username` (the owner username), `body` (1 to 500
  characters), `reply` (null, or up to 500 characters), `isRead`
  (true or false), and `createdAt`. The sender is never stored.

The rules in `firestore.rules` say: anyone can read a profile and can
create a message for that profile; only the owner can read their own
messages, save a reply, mark a message read, or delete a message.
No one else can read messages.

## Deploy, step by step

Do these in order. Nothing here needs a paid plan.

### 1. Create a free Firebase project

- Go to console.firebase.google.com and sign in with Google.
- Click Add project, give it a name (for example `ask`), and create it.
  You can turn Google Analytics off. It is not needed for Ask.

### 2. Turn on Authentication, Email and Password

- In the Firebase Console, open Build, then Authentication.
- Click Get started if it asks.
- Open the Sign-in method tab.
- Click Email/Password, turn on Enable, and save.
- Leave Email link sign-in off. Ask uses email and password only.

### 3. Create Cloud Firestore in production mode

- In the Firebase Console, open Build, then Firestore Database.
- Click Create database.
- Pick production mode, not test mode. Test mode lets anyone read
  and write everything, and it turns off after 30 days.
- Pick a location close to you, then create it.

### 4. Paste the Firestore Rules and Publish

- In Firestore Database, open the Rules tab.
- Open the file `firestore.rules` from this repo.
- Delete everything in the Rules editor and paste the whole file in.
- Press Publish. The rules take effect right away.
- Without this step, sending and reading messages will fail with a
  permission error.

### 5. Add a Web App and copy its config values

- In the Firebase Console, open Project Settings (the gear icon).
- Scroll to Your apps and click the web icon `</>`.
- Give the app a nickname (for example `ask-web`) and register it.
  You do not need Firebase Hosting for this step.
- Firebase shows a config object with six values: `apiKey`,
  `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`,
  and `appId`. Keep this page open. You need all six in step 6.
- Never put a service account key anywhere in this repo or in Vercel.
  The web config above is the only thing Ask needs.

### 6. Create a Vercel project named ask and set the six env vars

- Go to vercel.com and create a new project.
- Import this repo (`sabeerhub/Ask`) and name the project `ask`.
- If Vercel says the name `ask` is taken, pick the closest free name
  (for example `ask-app`). The site address will change, but the app
  itself works the same.
- In the Vercel project, go to Settings, then Environment Variables.
- Add all six, copying each value from the Firebase web config in
  step 5:
  - `VITE_FIREBASE_API_KEY`
  - `VITE_FIREBASE_AUTH_DOMAIN`
  - `VITE_FIREBASE_PROJECT_ID`
  - `VITE_FIREBASE_STORAGE_BUCKET`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - `VITE_FIREBASE_APP_ID`
- Tick both Production and Preview for each variable, then save.

### 7. Deploy

- Press Deploy in Vercel.
- Wait until the deployment shows Ready.

### 8. Test it on a real phone

- On your phone, sign up on the live site and claim a username.
- Copy your link from the inbox page.
- On a second phone (or ask a friend), open the link and send a test
  message. No login is needed to send.
- Back on your phone, open your inbox. The test message should be there,
  newest first. Try Mark read, Reply, Share, and Delete.
- For Share, pick Instagram, WhatsApp, or Facebook, check the card
  looks right, and try Download PNG.

## Run it on your own computer

```bash
cp .env.example .env
# Edit .env and put in your own six VITE_FIREBASE_* values
npm install
npm run dev
```

## Rate limit and safety, in plain words

- Public send page: 1 message per 30 seconds per browser. The limit is
  enforced in the browser (see `src/lib/rateLimit.ts`) and the message
  length is enforced in Firestore Rules (max 500 characters).
- A small bad-word list blocks obvious abuse words before sending
  (see `src/lib/badWords.ts`).
- Every Firebase call has an 8 second timeout, so a slow network shows
  an error instead of hanging the page (see `src/lib/firebase.ts`).
- Firestore Rules enforce the rest: a sender cannot set a reply or
  mark a message read when sending, and only the owner can read,
  reply to, or delete their own messages.
- Username uniqueness is checked before a profile is created, and a
  duplicate is handled cleanly ("That username is already taken").
  Two people claiming the exact same username at the exact same
  second could still both pass the check. That race is a v2 gap.
  Firestore has no unique field rule, so a proper fix needs a
  separate claim document, which is not in v1.

## System design checklist (v1)

- Index on searched columns: no Firestore composite index is needed
  in v1. Profiles are looked up by `username` (one field) and
  messages by `profileId` (one field), then sorted newest first in
  the browser.
- Rate limit on the public send endpoint: client-side only in v1
  (1 per 30 seconds per browser). Server-side limit: still missing.
  It needs a Firebase Cloud Function, which is a v2 job.
- Timeout on outside calls: added now. All Firebase calls time out
  after 8 seconds.
- Idempotency (double tap sends once): partly done. The Send button is
  disabled while a send is in flight, but there is no server-side
  send key yet. That is a v2 job.
- Server-side bad-word filtering: still missing. The block list is
  client-side only in v1, but Firestore Rules do enforce the 500
  character limit and block a sender from setting a reply or read
  flag. Anyone who opens the browser tools can still skip the word
  list. A server check is a v2 job.
- Real monitoring (errors, speed, uptime): still missing. Vercel and
  Firebase dashboards cover the basics for now; no alert is set up yet.
- Live verification: still untested. This build was checked locally
  only (`npm install`, `npm run build`, TypeScript check, and a local
  preview smoke check). The live Firebase save, the live send flow,
  the live inbox, the live reply, and the live share card on a real
  phone still need Mustapha to deploy and test, as in step 8 above.
  The `ask` Vercel name is also unproven. Vercel will confirm it when
  the project is created.
- Large scale items (read replicas, sharding, queues, search index):
  not needed at v1 size. Deferred until traffic demands one.

## Files

- `src/features/home/` home page
- `src/features/auth/` sign up and sign in
- `src/features/username/` claim a username
- `src/features/send/` public anonymous send page
- `src/features/inbox/` owner inbox, reply, and share card
- `src/components/` shared header
- `src/lib/` Firebase client, username rules, bad-word list, rate limit
- `firestore.rules` Firestore Security Rules, publish in step 4
- `src/lib/shareCard.ts` draws the 1080x1350 share card on a canvas
- `vercel.json` single-page app rewrite so `/u/<username>` loads
