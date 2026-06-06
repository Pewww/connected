import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { env } from "@/shared/config/env";

export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  plugins: [
    expoClient({
      storage: SecureStore,
      scheme: "connected"
    })
  ]
});

export function getAuthCookie() {
  return authClient.getCookie();
}
