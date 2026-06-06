import type { AuthVerifier } from "@/application/auth/auth-verifier";
import type { AuthenticatedUser } from "@/domain/users/authenticated-user";
import type { Env } from "@/main/env";
import { createAuth } from "./better-auth";

export class BetterAuthVerifier implements AuthVerifier {
  constructor(private readonly env: Env) {}

  async verify(headers: Headers): Promise<AuthenticatedUser | null> {
    const session = await createAuth(this.env).api.getSession({ headers });

    if (!session?.user) {
      return null;
    }

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name
    };
  }
}
