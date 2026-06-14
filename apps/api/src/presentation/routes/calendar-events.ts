import { and, desc, eq, gte, inArray, isNotNull, isNull, lte, or } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { BetterAuthVerifier } from "@/infrastructure/auth/better-auth-verifier";
import { createDb } from "@/infrastructure/db/client";
import {
  calendarEvents,
  eventRecurrences,
  eventReminders,
  notifications,
  roomMembers,
  roomOverlays,
  rooms,
  roomUserSettings,
  type CalendarEventRow
} from "@/infrastructure/db/schema";
import type { Env } from "@/main/env";
import { requireAuth, type AuthVariables } from "@/presentation/middleware/auth";

const repeatFrequencies = ["none", "daily", "weekly", "monthly", "yearly"] as const;
const reminderPresets = ["at_start", "1_hour_before", "1_day_before", "7_days_before"] as const;

const eventMutationSchema = z.object({
  roomId: z.string().uuid(),
  title: z.string(),
  description: z.string().optional().nullable(),
  startAt: z.string(),
  endAt: z.string(),
  allDay: z.boolean().default(false),
  timezone: z.string().min(1).default("UTC"),
  repeatFrequency: z.enum(repeatFrequencies).default("none"),
  reminders: z.array(z.enum(reminderPresets)).default([])
});

export const createCalendarEventRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

createCalendarEventRoutes.use("*", async (c, next) => {
  const authVerifier = new BetterAuthVerifier(c.env);
  return requireAuth<{ Bindings: Env; Variables: AuthVariables }>(authVerifier)(c, next);
});

createCalendarEventRoutes.get("/", listEvents);
createCalendarEventRoutes.get("", listEvents);
createCalendarEventRoutes.post("/", createEvent);
createCalendarEventRoutes.post("", createEvent);
createCalendarEventRoutes.get("/:eventId", getEvent);
createCalendarEventRoutes.patch("/:eventId", updateEvent);
createCalendarEventRoutes.delete("/:eventId", deleteEvent);

async function listEvents(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const roomId = c.req.query("roomId");
  const from = parseDateParam(c.req.query("from"));
  const to = parseDateParam(c.req.query("to"));

  if (!roomId || !from || !to || from > to) {
    return c.json({ error: "Valid roomId, from, and to are required" }, 400);
  }

  if (to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000) {
    return c.json({ error: "Calendar range is too large" }, 400);
  }

  const db = createDb(c.env);
  const user = c.get("user");
  const [membership] = await db
    .select({ id: roomMembers.id })
    .from(roomMembers)
    .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, user.id)))
    .limit(1);

  if (!membership) {
    return c.json({ error: "Room access is required" }, 403);
  }

  const sourceRoomIds = await getReadableRoomIds(c, roomId);
  const rows = await db
    .select({
      event: calendarEvents,
      repeatFrequency: eventRecurrences.frequency,
      sourceRoomName: rooms.name,
      sourceRoomColor: roomUserSettings.color
    })
    .from(calendarEvents)
    .innerJoin(rooms, eq(calendarEvents.roomId, rooms.id))
    .leftJoin(eventRecurrences, eq(eventRecurrences.eventId, calendarEvents.id))
    .leftJoin(
      roomUserSettings,
      and(eq(roomUserSettings.roomId, calendarEvents.roomId), eq(roomUserSettings.userId, user.id))
    )
    .where(
      and(
        inArray(calendarEvents.roomId, sourceRoomIds),
        isNull(calendarEvents.deletedAt),
        or(
          and(lte(calendarEvents.startAt, to), gte(calendarEvents.endAt, from)),
          and(isNotNull(eventRecurrences.frequency), lte(calendarEvents.startAt, to))
        )
      )
    );

  const remindersByEventId = await getRemindersByEventId(c, rows.map((row) => row.event.id));
  const events = rows.flatMap((row) =>
    expandEvent(row.event, {
      from,
      to,
      repeatFrequency: normalizeFrequency(row.repeatFrequency),
      reminders: remindersByEventId.get(row.event.id) ?? [],
      sourceRoomName: row.sourceRoomName,
      sourceRoomColor: row.sourceRoomColor ?? "#c86f4f",
      activeRoomId: roomId,
      userId: user.id
    })
  );

  events.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  return c.json({ events });
}

async function createEvent(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const parsed = await parseEventMutation(c);

  if ("response" in parsed) return parsed.response;

  const db = createDb(c.env);
  const sql = neon(c.env.DATABASE_URL);
  const user = c.get("user");
  const [membership] = await db
    .select({ id: roomMembers.id })
    .from(roomMembers)
    .where(and(eq(roomMembers.roomId, parsed.data.roomId), eq(roomMembers.userId, user.id)))
    .limit(1);

  if (!membership) {
    return c.json({ error: "Room access is required" }, 403);
  }

  const [eventRow] = await sql`
    insert into calendar_events (room_id, creator_user_id, title, description, start_at, end_at, all_day, timezone)
    values (
      ${parsed.data.roomId},
      ${user.id},
      ${parsed.data.title},
      ${parsed.data.description},
      ${parsed.data.startAt},
      ${parsed.data.endAt},
      ${parsed.data.allDay},
      ${parsed.data.timezone}
    )
    returning id, room_id, creator_user_id, title, description, start_at, end_at, all_day, timezone, created_at, updated_at, deleted_at
  ` as RawEventRow[];

  if (!eventRow) {
    return c.json({ error: "Failed to create event" }, 500);
  }

  await replaceEventDetails(c, eventRow.id, parsed.data.repeatFrequency, parsed.data.reminders);
  await createNotificationIntents(c, parsed.data.roomId, eventRow.id, "event_created");

  return c.json({ event: await getEventResponse(c, eventRow.id) }, 201);
}

async function getEvent(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const eventId = c.req.param("eventId");

  if (!eventId) {
    return c.json({ error: "Event id is required" }, 400);
  }

  const response = await getEventResponse(c, eventId);

  if (!response) {
    return c.json({ error: "Event not found" }, 404);
  }

  return c.json({ event: response });
}

async function updateEvent(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const parsed = await parseEventMutation(c);

  if ("response" in parsed) return parsed.response;

  const db = createDb(c.env);
  const sql = neon(c.env.DATABASE_URL);
  const user = c.get("user");
  const eventId = c.req.param("eventId");

  if (!eventId) {
    return c.json({ error: "Event id is required" }, 400);
  }

  const existing = await getExistingEventForMutation(c, eventId);

  if (!existing) {
    return c.json({ error: "Event not found" }, 404);
  }

  if (existing.creatorUserId !== user.id) {
    return c.json({ error: "Only the event creator can edit this event" }, 403);
  }

  if (existing.roomId !== parsed.data.roomId) {
    const [membership] = await db
      .select({ id: roomMembers.id })
      .from(roomMembers)
      .where(and(eq(roomMembers.roomId, parsed.data.roomId), eq(roomMembers.userId, user.id)))
      .limit(1);

    if (!membership) {
      return c.json({ error: "Room access is required" }, 403);
    }
  }

  const [eventRow] = await sql`
    update calendar_events
    set
      room_id = ${parsed.data.roomId},
      title = ${parsed.data.title},
      description = ${parsed.data.description},
      start_at = ${parsed.data.startAt},
      end_at = ${parsed.data.endAt},
      all_day = ${parsed.data.allDay},
      timezone = ${parsed.data.timezone},
      updated_at = now()
    where id = ${eventId}
      and deleted_at is null
    returning id
  ` as { id: string }[];

  if (!eventRow) {
    return c.json({ error: "Event not found" }, 404);
  }

  await replaceEventDetails(c, eventId, parsed.data.repeatFrequency, parsed.data.reminders);
  await createNotificationIntents(c, parsed.data.roomId, eventId, "event_updated");

  return c.json({ event: await getEventResponse(c, eventId) });
}

async function deleteEvent(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const sql = neon(c.env.DATABASE_URL);
  const user = c.get("user");
  const eventId = c.req.param("eventId");

  if (!eventId) {
    return c.json({ error: "Event id is required" }, 400);
  }

  const existing = await getExistingEventForMutation(c, eventId);

  if (!existing) {
    return c.json({ error: "Event not found" }, 404);
  }

  if (existing.creatorUserId !== user.id) {
    return c.json({ error: "Only the event creator can delete this event" }, 403);
  }

  await sql`
    update calendar_events
    set deleted_at = now(), updated_at = now()
    where id = ${eventId}
      and deleted_at is null
  `;

  return c.body(null, 204);
}

async function parseEventMutation(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const body = eventMutationSchema.safeParse(await readJson(c.req.raw));

  if (!body.success) {
    return { response: c.json({ error: "Invalid event request" }, 400) };
  }

  const title = body.data.title.trim();
  const startAt = parseDateParam(body.data.startAt);
  const endAt = parseDateParam(body.data.endAt);

  if (!title) {
    return { response: c.json({ error: "Event title is required" }, 400) };
  }

  if (!startAt || !endAt) {
    return { response: c.json({ error: "Valid start and end dates are required" }, 400) };
  }

  if (endAt < startAt) {
    return { response: c.json({ error: "Event end must not be before the start" }, 400) };
  }

  return {
    data: {
      ...body.data,
      title,
      description: body.data.description?.trim() ? body.data.description.trim() : null,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      reminders: Array.from(new Set(body.data.reminders))
    }
  };
}

async function getReadableRoomIds(c: Context<{ Bindings: Env; Variables: AuthVariables }>, activeRoomId: string) {
  const db = createDb(c.env);
  const user = c.get("user");
  const memberCount = await getRoomMemberCount(c, activeRoomId);

  if (memberCount !== 1) {
    return [activeRoomId];
  }

  const overlayRows = await db
    .select({ overlayRoomId: roomOverlays.overlayRoomId })
    .from(roomOverlays)
    .innerJoin(roomMembers, and(eq(roomMembers.roomId, roomOverlays.overlayRoomId), eq(roomMembers.userId, user.id)))
    .where(and(eq(roomOverlays.userId, user.id), eq(roomOverlays.personalRoomId, activeRoomId)));

  return [activeRoomId, ...overlayRows.map((row) => row.overlayRoomId)];
}

async function getRoomMemberCount(c: Context<{ Bindings: Env; Variables: AuthVariables }>, roomId: string) {
  const db = createDb(c.env);
  const rows = await db
    .select({ id: roomMembers.id })
    .from(roomMembers)
    .where(eq(roomMembers.roomId, roomId));

  return rows.length;
}

async function getExistingEventForMutation(c: Context<{ Bindings: Env; Variables: AuthVariables }>, eventId: string) {
  const db = createDb(c.env);
  const user = c.get("user");
  const [row] = await db
    .select({
      id: calendarEvents.id,
      roomId: calendarEvents.roomId,
      creatorUserId: calendarEvents.creatorUserId
    })
    .from(calendarEvents)
    .innerJoin(roomMembers, and(eq(roomMembers.roomId, calendarEvents.roomId), eq(roomMembers.userId, user.id)))
    .where(and(eq(calendarEvents.id, eventId), isNull(calendarEvents.deletedAt)))
    .limit(1);

  return row;
}

async function getEventResponse(c: Context<{ Bindings: Env; Variables: AuthVariables }>, eventId: string) {
  const db = createDb(c.env);
  const user = c.get("user");
  const [row] = await db
    .select({
      event: calendarEvents,
      repeatFrequency: eventRecurrences.frequency,
      sourceRoomName: rooms.name,
      sourceRoomColor: roomUserSettings.color
    })
    .from(calendarEvents)
    .innerJoin(roomMembers, and(eq(roomMembers.roomId, calendarEvents.roomId), eq(roomMembers.userId, user.id)))
    .innerJoin(rooms, eq(rooms.id, calendarEvents.roomId))
    .leftJoin(eventRecurrences, eq(eventRecurrences.eventId, calendarEvents.id))
    .leftJoin(
      roomUserSettings,
      and(eq(roomUserSettings.roomId, calendarEvents.roomId), eq(roomUserSettings.userId, user.id))
    )
    .where(and(eq(calendarEvents.id, eventId), isNull(calendarEvents.deletedAt)))
    .limit(1);

  if (!row) return null;

  const remindersByEventId = await getRemindersByEventId(c, [eventId]);

  return toEventResponse(row.event, {
    repeatFrequency: normalizeFrequency(row.repeatFrequency),
    reminders: remindersByEventId.get(row.event.id) ?? [],
    sourceRoomName: row.sourceRoomName,
    sourceRoomColor: row.sourceRoomColor ?? "#c86f4f",
    isOverlay: false,
    userId: user.id
  });
}

async function getRemindersByEventId(c: Context<{ Bindings: Env; Variables: AuthVariables }>, eventIds: string[]) {
  if (eventIds.length === 0) return new Map<string, string[]>();

  const db = createDb(c.env);
  const rows = await db
    .select({
      eventId: eventReminders.eventId,
      preset: eventReminders.preset
    })
    .from(eventReminders)
    .where(inArray(eventReminders.eventId, eventIds));
  const remindersByEventId = new Map<string, string[]>();

  for (const row of rows) {
    remindersByEventId.set(row.eventId, [...(remindersByEventId.get(row.eventId) ?? []), row.preset]);
  }

  return remindersByEventId;
}

async function replaceEventDetails(
  c: Context<{ Bindings: Env; Variables: AuthVariables }>,
  eventId: string,
  repeatFrequency: RepeatFrequency,
  reminders: string[]
) {
  const sql = neon(c.env.DATABASE_URL);

  await sql`delete from event_recurrences where event_id = ${eventId}`;
  await sql`delete from event_reminders where event_id = ${eventId}`;

  if (repeatFrequency !== "none") {
    await sql`
      insert into event_recurrences (event_id, frequency)
      values (${eventId}, ${repeatFrequency})
    `;
  }

  for (const reminder of reminders) {
    await sql`
      insert into event_reminders (event_id, preset)
      values (${eventId}, ${reminder})
    `;
  }
}

async function createNotificationIntents(
  c: Context<{ Bindings: Env; Variables: AuthVariables }>,
  roomId: string,
  eventId: string,
  type: "event_created" | "event_updated"
) {
  const db = createDb(c.env);
  const user = c.get("user");
  const recipients = await db
    .select({ userId: roomMembers.userId })
    .from(roomMembers)
    .where(eq(roomMembers.roomId, roomId));

  const values = recipients
    .filter((recipient) => recipient.userId !== user.id)
    .map((recipient) => ({
      recipientUserId: recipient.userId,
      actorUserId: user.id,
      roomId,
      eventId,
      type
    }));

  if (values.length === 0) return;

  await db.insert(notifications).values(values).onConflictDoNothing();
}

function expandEvent(
  event: CalendarEventRow,
  options: {
    from: Date;
    to: Date;
    repeatFrequency: RepeatFrequency;
    reminders: string[];
    sourceRoomName: string;
    sourceRoomColor: string;
    activeRoomId: string;
    userId: string;
  }
) {
  const isOverlay = event.roomId !== options.activeRoomId;

  if (options.repeatFrequency === "none") {
    return overlaps(event.startAt, event.endAt, options.from, options.to)
      ? [
          toEventResponse(event, {
            repeatFrequency: options.repeatFrequency,
            reminders: options.reminders,
            sourceRoomName: options.sourceRoomName,
            sourceRoomColor: options.sourceRoomColor,
            isOverlay,
            userId: options.userId
          })
        ]
      : [];
  }

  const instances = [];
  let occurrenceStart = new Date(event.startAt);
  let occurrenceEnd = new Date(event.endAt);
  let index = 0;

  while (occurrenceEnd < options.from && index < 800) {
    occurrenceStart = advanceDate(occurrenceStart, options.repeatFrequency);
    occurrenceEnd = advanceDate(occurrenceEnd, options.repeatFrequency);
    index += 1;
  }

  while (occurrenceStart <= options.to && index < 1200) {
    if (overlaps(occurrenceStart, occurrenceEnd, options.from, options.to)) {
      instances.push(
        toEventResponse(
          {
            ...event,
            startAt: occurrenceStart,
            endAt: occurrenceEnd
          },
          {
            repeatFrequency: options.repeatFrequency,
            reminders: options.reminders,
            sourceRoomName: options.sourceRoomName,
            sourceRoomColor: options.sourceRoomColor,
            isOverlay,
            userId: options.userId,
            instanceIndex: index
          }
        )
      );
    }

    occurrenceStart = advanceDate(occurrenceStart, options.repeatFrequency);
    occurrenceEnd = advanceDate(occurrenceEnd, options.repeatFrequency);
    index += 1;
  }

  return instances;
}

function toEventResponse(
  event: CalendarEventRow,
  options: {
    repeatFrequency: RepeatFrequency;
    reminders: string[];
    sourceRoomName: string;
    sourceRoomColor: string;
    isOverlay: boolean;
    userId: string;
    instanceIndex?: number;
  }
) {
  return {
    id: event.id,
    instanceId: options.instanceIndex === undefined ? event.id : `${event.id}:${options.instanceIndex}`,
    roomId: event.roomId,
    sourceRoomId: event.roomId,
    sourceRoomName: options.sourceRoomName,
    sourceRoomColor: options.sourceRoomColor,
    creatorUserId: event.creatorUserId,
    title: event.title,
    description: event.description,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    allDay: event.allDay,
    timezone: event.timezone,
    repeatFrequency: options.repeatFrequency,
    reminders: options.reminders,
    isOverlay: options.isOverlay,
    canEdit: !options.isOverlay && event.creatorUserId === options.userId,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString()
  };
}

function normalizeFrequency(value: string | null): RepeatFrequency {
  if (value === "daily" || value === "weekly" || value === "monthly" || value === "yearly") return value;
  return "none";
}

function advanceDate(date: Date, frequency: Exclude<RepeatFrequency, "none">) {
  const next = new Date(date);

  if (frequency === "daily") next.setUTCDate(next.getUTCDate() + 1);
  if (frequency === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  if (frequency === "monthly") next.setUTCMonth(next.getUTCMonth() + 1);
  if (frequency === "yearly") next.setUTCFullYear(next.getUTCFullYear() + 1);

  return next;
}

function overlaps(startAt: Date, endAt: Date, from: Date, to: Date) {
  return startAt <= to && endAt >= from;
}

function parseDateParam(value?: string | null) {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

type RepeatFrequency = (typeof repeatFrequencies)[number];

interface RawEventRow {
  id: string;
  room_id: string;
  creator_user_id: string;
  title: string;
  description: string | null;
  start_at: Date | string;
  end_at: Date | string;
  all_day: boolean;
  timezone: string;
  created_at: Date | string;
  updated_at: Date | string;
  deleted_at: Date | string | null;
}
