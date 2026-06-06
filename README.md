# Connected

React Native MVP scaffold with an Expo/FSD mobile client and a Hono/Cloudflare Workers API.

## Stack

- Mobile: Expo SDK 56, React Native, Expo Router, NativeWind, React Native Reusables
- API: Cloudflare Workers, Hono, Layered Architecture
- Auth: Self-hosted Better Auth with Neon Postgres
- Data: Neon Postgres through `@neondatabase/serverless` and Drizzle
- Storage: Cloudflare R2

## Setup

1. Create a pooled Neon connection string and set it as `DATABASE_URL`.
2. Generate `BETTER_AUTH_SECRET` with `openssl rand -base64 32`.
3. Create a Cloudflare R2 bucket and bind it as `IMAGES_BUCKET`.
4. Copy each `.env.example` file and fill in values.
5. Install dependencies:

```bash
pnpm install
```

6. Run the API:

```bash
pnpm run dev:api
```

7. Run the mobile app:

```bash
pnpm run dev:mobile
```

See [docs/architecture.md](docs/architecture.md) for the architecture notes.
See [docs/neon-setup.md](docs/neon-setup.md) for Neon setup.
