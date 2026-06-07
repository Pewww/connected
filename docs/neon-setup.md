# Neon Setup

## What the Neon screen means

The `npx neonctl@latest init` command configures Neon developer tooling such as MCP and IDE helpers. It is useful, but it is not required for this app to connect to Neon.

For this project, the runtime connection is the branch connection string copied into env files.

## Local API env

Create these ignored local files:

- `apps/api/.env`: used by Drizzle commands.
- `apps/api/.dev.vars`: used by `wrangler dev`.

Both files should contain the same Neon connection string:

```bash
DATABASE_URL="postgresql://..."
```

The backend also needs Better Auth settings before protected routes work:

```bash
BETTER_AUTH_SECRET="generate-with-openssl-rand-base64-32"
BETTER_AUTH_URL="http://127.0.0.1:8787"
BETTER_AUTH_API_KEY="ba_..."
TRUSTED_ORIGINS="connected://,http://localhost:8081,http://127.0.0.1:8081"
```

## Apply the database schema

After `DATABASE_URL` is set:

```bash
pnpm --filter @connected/api db:push
```

This creates the Better Auth tables plus the `images` table in Neon from the Drizzle schema.

## Security note

If a connection string was shown in a screenshot or shared outside your machine, rotate the database password in Neon before using it in production.
