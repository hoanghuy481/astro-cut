# Cutia

<p>
  Privacy-first, open-source video editing.<br />
  Build, trim, layer, and export directly from your browser.
</p>

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](.github/CONTRIBUTING.md)

---

## At a Glance

Cutia is designed for creators who want a clean editing workflow without subscriptions, tracking, or watermark traps.

- Local-first editing mindset
- Timeline-based multi-track workflow
- Real-time preview while editing
- Open-source and contribution-friendly

## Why Cutia Exists

Most lightweight editors are either too limited or progressively locked behind paywalls.  
Cutia focuses on a simple idea: powerful basics should stay accessible.

## What You Can Do

- Arrange clips in a timeline
- Layer video, text, audio, and stickers
- Preview changes in real time
- Export without watermark pressure

## Stack Snapshot

- `Next.js` application in `apps/web`
- `pnpm` for dependency management and scripts
- `PostgreSQL + Redis` (optional for frontend-only work)
- `TypeScript` across the project

## Quick Start (Fast Path)

```bash
git clone <your-fork-url>
cd cutia/apps/web
cp .env.example .env.local
pnpm install
pnpm run dev:web
```

Open `http://localhost:3000`.

## Full Local Setup (With Services)

Start only the backing services for local development:

```bash
docker compose up redis serverless-redis-http -d
```

Then in `apps/web`:

```bash
cp .env.example .env.local
```

Required env values:

```bash
UPSTASH_REDIS_REST_URL="http://localhost:8079"
UPSTASH_REDIS_REST_TOKEN="cutia_redis_token"
NODE_ENV="development"
```

To enable authentication, also start PostgreSQL and add these env values:

```bash
docker compose up redis serverless-redis-http postgres -d
```

```bash
DATABASE_URL="postgresql://cutia:cutia@localhost:5432/cutia"
BETTER_AUTH_SECRET="your-generated-secret-here"
```

Generate `BETTER_AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Run:

```bash
pnpm run db:migrate
pnpm run dev:web
```

## Contributing

Contributions are welcome. Check `.github/CONTRIBUTING.md` before opening a PR.

Current high-impact areas:

- Timeline behavior and interaction quality
- Project management and reliability
- Performance tuning and bug fixing
- UI improvements outside preview internals

Areas currently under active refactor:

- Preview panel internals (fonts/stickers/effects)
- Export pipeline internals

## Docker Deployment

Docker Compose runs the web app, PostgreSQL, Redis, and the Redis REST
compatibility service. PostgreSQL migrations run automatically before the web
app starts.

1. Copy the deployment environment file and generate URL-safe secrets:

   ```bash
   cp .env.example .env
   openssl rand -hex 24
   openssl rand -hex 32
   openssl rand -hex 32
   ```

   Set the generated values as `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, and
   `UPSTASH_REDIS_REST_TOKEN`, respectively. For a public deployment, also set
   `NEXT_PUBLIC_SITE_URL` to the final HTTPS URL before building.

2. Build and start the services:

   ```bash
   docker compose up --build -d
   docker compose ps
   ```

   The app listens on port `3000`; set `APP_PORT` in `.env` to change the host
   port. Open `http://localhost:3000` for a local deployment.

For hosting on a VPS, put the app behind a reverse proxy that terminates HTTPS
and forwards requests to port `3000`. Set `NEXT_PUBLIC_SITE_URL` to that HTTPS
origin and rebuild with `docker compose up --build -d`. Do not expose the
PostgreSQL or Redis ports publicly. Back up the `postgres_data` and `redis_data`
Docker volumes regularly. Optional Freesound and Cloudflare R2 integrations can
be configured with the matching variables in `.env`.

To follow logs or stop the deployment:

```bash
docker compose logs -f web
docker compose down
```

`docker compose down` preserves the database and Redis volumes. To delete
persistent data as well, run `docker compose down -v`.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmsgbyte%2Fcutia&project-name=cutia&repository-name=cutia)

## License

Released under the [MIT License](LICENSE).

<p align="right">
  <sub><sup>NOTE: fork from opencut (#fca99d6126c31fbb18ed9f1034cee6f940b040e8)</sup></sub>
</p>
# astro-cut
# astro-cut
