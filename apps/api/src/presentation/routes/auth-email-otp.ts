import { Hono } from "hono";
import { z } from "zod";
import type { Env } from "@/main/env";
import { createAuth, sendSignInOtpEmail } from "@/infrastructure/auth/better-auth";

const sendOtpBodySchema = z.object({
  email: z.email(),
  type: z.literal("sign-in")
});

export const createAuthEmailOtpRoutes = new Hono<{ Bindings: Env }>();

createAuthEmailOtpRoutes.post("/send-verification-otp", async (c) => {
  const body = sendOtpBodySchema.safeParse(await readJson(c.req.raw));

  if (!body.success) {
    return c.json({ error: "Invalid email OTP request" }, 400);
  }

  const email = body.data.email.trim().toLowerCase();
  const auth = createAuth(c.env);
  const otp = await auth.api.createVerificationOTP({
    body: {
      email,
      type: body.data.type
    }
  });

  try {
    await sendSignInOtpEmail(c.env, email, otp);
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : "Failed to send email OTP" }, 502);
  }

  return c.json({ success: true });
});

async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
