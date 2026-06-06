import type { AuthenticatedUser } from "@/domain/users/authenticated-user";

export interface AuthVerifier {
  verify(headers: Headers): Promise<AuthenticatedUser | null>;
}
