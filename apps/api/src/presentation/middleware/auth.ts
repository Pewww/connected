import type { MiddlewareHandler } from "hono";
import type { AuthVerifier } from "@/application/auth/auth-verifier";
import type { AuthenticatedUser } from "@/domain/users/authenticated-user";

export interface AuthVariables {
  user: AuthenticatedUser;
}

export function requireAuth<E extends { Variables: AuthVariables }>(authVerifier: AuthVerifier): MiddlewareHandler<E> {
  return async (c, next) => {
    const user = await authVerifier.verify(c.req.raw.headers);

    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    c.set("user", user);
    await next();
  };
}
