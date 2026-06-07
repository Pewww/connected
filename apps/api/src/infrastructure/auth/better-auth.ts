import { betterAuth } from "better-auth";
import { dash } from "@better-auth/infra";
import { sendEmail } from "@better-auth/infra/email";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins";
import type { Env } from "@/main/env";
import { createDb } from "@/infrastructure/db/client";
import * as schema from "@/infrastructure/db/schema";

const DEFAULT_EMAIL_API_TIMEOUT_MS = 10_000;

export function createAuth(env: Env) {
  const betterAuthApiKey = requireBetterAuthApiKey(env.BETTER_AUTH_API_KEY);

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: parseTrustedOrigins(env.TRUSTED_ORIGINS),
    database: drizzleAdapter(createDb(env), {
      provider: "pg",
      schema
    }),
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 10 * 60,
        resendStrategy: "rotate",
        disableSignUp: false,
        allowedAttempts: 3,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp }) {
          await sendSignInOtpEmail(env, email, otp);
        }
      }),
      dash({
        apiKey: betterAuthApiKey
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

export async function sendSignInOtpEmail(env: Env, email: string, otp: string) {
  const result = await sendEmail(
    {
      template: "sign-in-otp",
      to: email,
      variables: {
        otpCode: otp,
        userEmail: email,
        appName: "Connected",
        expirationMinutes: "10"
      }
    },
    {
      apiKey: requireBetterAuthApiKey(env.BETTER_AUTH_API_KEY),
      apiUrl: env.BETTER_AUTH_INFRA_API_URL,
      apiTimeout: getEmailApiTimeoutMs(env.BETTER_AUTH_INFRA_API_TIMEOUT_MS)
    }
  );

  if (!result.success) {
    const message = mapEmailSendError(result.error);

    console.error("Failed to send sign-in OTP email", {
      email,
      error: result.error,
      message
    });
    throw new Error(message);
  }
}

function requireBetterAuthApiKey(value: string | undefined) {
  if (!value) {
    throw new Error("BETTER_AUTH_API_KEY is required to send email OTP codes.");
  }

  return value;
}

function parseTrustedOrigins(value?: string) {
  return value
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function getEmailApiTimeoutMs(value?: string) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_EMAIL_API_TIMEOUT_MS;
  }

  return parsed;
}

function mapEmailSendError(message?: string) {
  if (message === "The operation was aborted") {
    return "Email service timed out. Please try again.";
  }

  return message || "Failed to send sign-in OTP email.";
}
