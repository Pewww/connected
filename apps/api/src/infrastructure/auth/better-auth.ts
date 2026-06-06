import { betterAuth } from "better-auth";
import { dash } from "@better-auth/infra";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Env } from "@/main/env";
import { createDb } from "@/infrastructure/db/client";
import * as schema from "@/infrastructure/db/schema";

export function createAuth(env: Env) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: parseTrustedOrigins(env.TRUSTED_ORIGINS),
    database: drizzleAdapter(createDb(env), {
      provider: "pg",
      schema
    }),
    emailAndPassword: {
      enabled: true
    },
    plugins: [
      dash({
        apiKey: env.BETTER_AUTH_API_KEY
      })
    ],
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60
      }
    }
  });
}

function parseTrustedOrigins(value?: string) {
  return value
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}
