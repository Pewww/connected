import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./env";
import { createAuth } from "@/infrastructure/auth/better-auth";
import { createAuthEmailOtpRoutes } from "@/presentation/routes/auth-email-otp";
import { createCalendarEventRoutes } from "@/presentation/routes/calendar-events";
import { createImageRoutes } from "@/presentation/routes/images";
import { createMeRoutes } from "@/presentation/routes/me";
import { createNotificationRoutes } from "@/presentation/routes/notifications";
import { createProfileRoutes } from "@/presentation/routes/profile";
import { createRoomRoutes } from "@/presentation/routes/rooms";

export function createApp(env: Env) {
  const app = new Hono<{ Bindings: Env }>();

  app.use(
    "*",
    cors({
      origin: (origin) => origin,
      allowHeaders: ["Cookie", "Content-Type"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      credentials: true
    })
  );

  app.route("/api/auth/email-otp", createAuthEmailOtpRoutes);
  app.on(["GET", "POST"], "/api/auth/*", (c) => createAuth(c.env).handler(c.req.raw));

  app.get("/health", (c) =>
    c.json({
      ok: true,
      service: "connected-api"
    })
  );

  app.route("/api/me", createMeRoutes);
  app.route("/api/profile", createProfileRoutes);
  app.route("/api/rooms", createRoomRoutes);
  app.route("/api/calendar/events", createCalendarEventRoutes);
  app.route("/api/notifications", createNotificationRoutes);
  app.route("/api/images", createImageRoutes);

  app.notFound((c) => c.json({ error: "Not found" }, 404));

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: "Internal server error" }, 500);
  });

  return app;
}
