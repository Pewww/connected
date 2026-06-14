import { Platform } from "react-native";
import { env } from "@/shared/config/env";
import { getAuthCookie } from "./auth-client";

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | Record<string, unknown>;
  authenticated?: boolean;
};

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if ((options.authenticated ?? true) && Platform.OS !== "web") {
    const cookie = getAuthCookie();
    if (cookie) headers.set("Cookie", cookie);
  }

  const response = await fetch(`${env.apiUrl}${path}`, {
    ...options,
    headers,
    body: serializeBody(options.body),
    credentials: Platform.OS === "web" ? "include" : "omit"
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function serializeBody(body: ApiOptions["body"]) {
  if (body === undefined) return undefined;
  if (body instanceof FormData) return body;
  if (typeof body === "string") return body;
  return JSON.stringify(body);
}

async function readError(response: Response) {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? "Request failed";
  } catch {
    return "Request failed";
  }
}
