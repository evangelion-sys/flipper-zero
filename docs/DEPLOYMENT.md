# FLIPPER LAB — Deployment Guide

## 1. Hosting Recommendation

Because FLIPPER LAB executes entirely in browser memory/storage with zero backend database or API keys, **Vercel** (hobby or team tier) is the recommended deployment platform. Self-hosted Node.js (`next start` or `output: standalone`) is also supported.

## 2. Environment Variables

No secrets or external API keys are required.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Required for non-Vercel `production` builds; optional on Vercel | `http://localhost:3000` in dev; Vercel system HTTPS origin (`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`) when `VERCEL=1` | Canonical base URL for `robots.txt`, `sitemap.xml`, OpenGraph, and canonical URLs |
| `NEXT_OUTPUT_STANDALONE` | Optional | unset | Set to `true` only when building `.next/standalone/server.js` for Docker/VM Node hosting |

## 3. Deploying to Vercel

1. Connect the repository to Vercel (framework preset: **Next.js** — `vercel.json` preconfigures `bun install --frozen-lockfile`, `npm run build`, and `cleanUrls`).
2. Optionally set `NEXT_PUBLIC_APP_URL` to your custom production domain (`https://your-domain.example`). If omitted on Vercel (`VERCEL=1`), `config/site.ts` automatically resolves the Vercel production/preview HTTPS URL; non-Vercel production builds fail if unset or localhost.
3. Ensure Node.js `20.x` is active (`.nvmrc` specifies `20.18.0`).
4. Trigger deployment. All HTTP security headers configured in `next.config.ts` (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`) and `/sw.js` cache headers are automatically served.

## 4. Self-Hosted Node.js Deployment

```bash
# Option A: Standard Next.js server (port 3000)
bun install --frozen-lockfile
npm run build
npm run start

# Option B: Standalone Node server bundle
bun install --frozen-lockfile
npm run build:standalone
PORT=3000 npm run start:standalone
```

## 5. Low-Memory Container Build Guidance

`package.json` and `next.config.ts` intentionally bound Node heap (`--max-old-space-size=1536`), limit experimental CPU workers (`cpus: 1`), enable `webpackMemoryOptimizations: true`, and serialize webpack compilation (`parallelism = 1`) so production builds complete reliably inside 4 GB / 0-swap containers without OOM crashes. Avoid running `next dev` concurrently with `npm run build` on 4 GB hosts.
