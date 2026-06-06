import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { Env } from "@/main/env";
import * as schema from "./schema";

export function createDb(env: Pick<Env, "DATABASE_URL">) {
  const sql = neon(env.DATABASE_URL);
  return drizzle(sql, { schema });
}

export type DbClient = ReturnType<typeof createDb>;
