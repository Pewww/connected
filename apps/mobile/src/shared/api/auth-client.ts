import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { env } from "@/shared/config/env";

const authStorage = {
  getItem(key: string) {
    if (Platform.OS === "web") {
      return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
    }

    return SecureStore.getItem(key);
  },
  setItem(key: string, value: string) {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, value);
      }
      return;
    }

    SecureStore.setItem(key, value);
  }
};

export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  plugins: [
    emailOTPClient(),
    expoClient({
      storage: authStorage,
      scheme: "connected"
    })
  ]
});

export function getAuthCookie() {
  return authClient.getCookie();
}
