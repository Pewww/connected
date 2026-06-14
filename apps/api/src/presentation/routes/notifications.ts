import { and, desc, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { BetterAuthVerifier } from "@/infrastructure/auth/better-auth-verifier";
import { createDb } from "@/infrastructure/db/client";
import { calendarEvents, notifications, rooms } from "@/infrastructure/db/schema";
import type { Env } from "@/main/env";
import { requireAuth, type AuthVariables } from "@/presentation/middleware/auth";

export const createNotificationRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

createNotificationRoutes.use("*", async (c, next) => {
  const authVerifier = new BetterAuthVerifier(c.env);
  return requireAuth<{ Bindings: Env; Variables: AuthVariables }>(authVerifier)(c, next);
});

createNotificationRoutes.get("/", listNotifications);
createNotificationRoutes.get("", listNotifications);
createNotificationRoutes.post("/:notificationId/read", markNotificationRead);

async function listNotifications(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const db = createDb(c.env);
  const user = c.get("user");
  const rows = await db
    .select({
      notification: notifications,
      roomName: rooms.name,
      eventTitle: calendarEvents.title
    })
    .from(notifications)
    .innerJoin(rooms, eq(rooms.id, notifications.roomId))
    .leftJoin(calendarEvents, eq(calendarEvents.id, notifications.eventId))
    .where(eq(notifications.recipientUserId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  return c.json({
    notifications: rows.map((row) => ({
      id: row.notification.id,
      recipientUserId: row.notification.recipientUserId,
      actorUserId: row.notification.actorUserId,
      roomId: row.notification.roomId,
      roomName: row.roomName,
      eventId: row.notification.eventId,
      eventTitle: row.eventTitle,
      type: row.notification.type,
      readAt: row.notification.readAt?.toISOString() ?? null,
      createdAt: row.notification.createdAt.toISOString()
    }))
  });
}

async function markNotificationRead(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const db = createDb(c.env);
  const user = c.get("user");
  const notificationId = c.req.param("notificationId");

  if (!notificationId) {
    return c.json({ error: "Notification id is required" }, 400);
  }

  const [notification] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.recipientUserId, user.id)))
    .returning();

  if (!notification) {
    return c.json({ error: "Notification not found" }, 404);
  }

  return c.json({
    notification: {
      id: notification.id,
      readAt: notification.readAt?.toISOString() ?? null
    }
  });
}
