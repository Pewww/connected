import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";
import { env } from "@/shared/config/env";

export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  plugins: [
    emailOTPClient(),
    expoClient({
      storage: SecureStore,
      scheme: "connected"
    })
  ]
});

export function getAuthCookie() {
  return authClient.getCookie();
}
