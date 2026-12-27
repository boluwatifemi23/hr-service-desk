# Going live: Turso + Vercel (both free)

About 20 minutes. You need a GitHub account with this project pushed to it.
Commands are for Windows Command Prompt (cmd).

## 1. Create the Turso database

1. Go to https://app.turso.tech and sign up with GitHub.
2. Click **Create Database**. Name it `hr-service-desk`. For the location, pick the one nearest Frankfurt (Vercel runs this app in Frankfurt, `fra1`, see `vercel.json`). If you pick somewhere else, change `fra1` in `vercel.json` to the Vercel region nearest it.
3. Open the database and copy its **URL**. It starts with `libsql://`.
4. Click **Create Token**, choose read and write, no expiry, and copy the token. You only see it once.

## 2. Fill the live database from your laptop

In the project folder, create `.env.local` (git never uploads it):

```
cd /d C:\Users\Hello\hr-service-desk
copy .env.example .env.local
notepad .env.local
```

Change it to (your own values):

```
DATABASE_URL=libsql://hr-service-desk-yourname.turso.io
DATABASE_AUTH_TOKEN=paste-the-token-here
CRON_SECRET=make-up-a-long-random-sentence-with-numbers-2027
```

Then run:

```
npm run db:setup
```

It should say `Database: Turso (live)` and `Done`. This takes 15 to 40 seconds over the internet.

**Important:** while `.env.local` exists, `npm run dev` on your laptop also uses the live database. To go back to the local file, rename it: `ren .env.local .env.live`.

## 3. Put it on Vercel

1. Go to https://vercel.com and sign up with GitHub.
2. **Add New → Project**, pick your `hr-service-desk` repository, click **Import**.
3. Open **Environment Variables** and add the same three:
   - `DATABASE_URL`
   - `DATABASE_AUTH_TOKEN`
   - `CRON_SECRET`
4. Click **Deploy**. After about 2 minutes you get a link like `hr-service-desk-yourname.vercel.app`.

## 4. Check it

- Open the link. The landing page loads, then **Open demo** should show the dashboard with 28 staff.
- Press **+1 working day**. Reminders and posts should appear in the bell.
- Switch to Chidinma and submit leave, then switch to Tunde and approve it.
- In Vercel, **Settings → Cron Jobs** should list `/api/cron/reset`. It resets the demo every night at 23:00 UTC (midnight in Lagos), so every visitor starts clean. Click **Run** to test it.

## 5. Updating later

Every `git push` deploys again automatically. If a stage adds a table, run `npm run db:setup` again with `.env.local` in place before you push.

## If something goes wrong

| What you see | What to do |
|---|---|
| `no such table` on the live link | Step 2 wasn't run against Turso. Run `npm run db:setup` with `.env.local` filled. |
| `Database: file:local.db` when you meant Turso | `.env.local` is missing or misspelled. It must be in the project folder. |
| `401` / `Unauthorized` from Turso | The token is wrong or was copied with a space. Make a new one. |
| Build fails on Vercel | Open the build log. Run `npm run build` on your laptop to see the same error. |
| Reset demo button takes a while live | Normal. It rebuilds all demo data over the network (about 20 seconds). |
