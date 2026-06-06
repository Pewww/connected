import { Hono, type Context } from "hono";
import type { Env } from "@/main/env";
import { BetterAuthVerifier } from "@/infrastructure/auth/better-auth-verifier";
import { requireAuth, type AuthVariables } from "@/presentation/middleware/auth";

export const createMeRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

createMeRoutes.use("*", async (c, next) => {
  const authVerifier = new BetterAuthVerifier(c.env);
  return requireAuth<{ Bindings: Env; Variables: AuthVariables }>(authVerifier)(c, next);
});

const getMe = (c: Context<{ Variables: AuthVariables }>) => {
  return c.json({ user: c.get("user") });
};

createMeRoutes.get("/", getMe);
createMeRoutes.get("", getMe);
