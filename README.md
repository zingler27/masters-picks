# Masters Pick ’em

Next.js app for nine friends: three OWGR-tier picks each, four-day gross scores, and a missed-cut rule (Saturday and Sunday default to **80** strokes when **Missed cut** is checked after Friday).

## Field and rankings

Edit `data/players.json` to match the real Masters field and [OWGR](https://www.owgr.com/) tiers before the tournament. Tier rules in the UI:

- **Top 10** — OWGR 1–10  
- **11–25** — OWGR 11–25  
- **Longshot** — OWGR 26+ (mid-pack), 51+, or unranked amateurs (`owgrRank: null`)

## GitHub

From this folder:

```bash
git init
git add .
git commit -m "Initial Masters pick em app"
```

Create a new repository on GitHub, add it as `origin`, and `git push -u origin main`.

## Shared data (Vercel)

1. Push this repo to GitHub and import it in [Vercel](https://vercel.com).
2. In the Vercel project, open **Storage** → add **Redis** (Upstash) via the Marketplace.
3. Connect the database to the project so `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set.

Without Redis, picks and scores are kept in **localStorage** for that browser only.

## Local development

```bash
cd masters-picks
npm install --cache ./.npm-cache   # use a local cache if ~/.npm has permission issues
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## npm cache permission errors (macOS)

If `npm install` fails on `~/.npm`, fix ownership once:

```bash
sudo chown -R "$(whoami)" ~/.npm
```

Or keep using `npm install --cache ./.npm-cache` inside this folder.
