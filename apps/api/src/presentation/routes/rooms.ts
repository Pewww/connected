import { neon } from "@neondatabase/serverless";
import { and, count, eq, inArray } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { z } from "zod";
import type { Env } from "@/main/env";
import { BetterAuthVerifier } from "@/infrastructure/auth/better-auth-verifier";
import { createDb } from "@/infrastructure/db/client";
import {
  roomMembers,
  roomOverlays,
  rooms,
  roomUserSettings,
  userProfiles,
  type RoomMemberRow,
  type RoomRow
} from "@/infrastructure/db/schema";
import { requireAuth, type AuthVariables } from "@/presentation/middleware/auth";

const createRoomSchema = z.object({
  name: z.string(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional()
});

const joinRoomSchema = z.object({
  inviteCode: z.string()
});

const updateRoomSettingsSchema = z.object({
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  overlayRoomIds: z.array(z.string().uuid()).optional()
});

const inviteCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const maxInviteCodeAttempts = 5;
const defaultRoomColor = "#c86f4f";

interface RawRoomMutationRow {
  room_id: string;
  room_name: string;
  invite_code: string;
  created_by_user_id: string;
  room_created_at: Date | string;
  room_updated_at: Date | string;
  membership_id: string;
  membership_room_id: string;
  membership_user_id: string;
  membership_joined_at: Date | string;
  created_by_invite_code: string | null;
}

export const createRoomRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

createRoomRoutes.use("*", async (c, next) => {
  const authVerifier = new BetterAuthVerifier(c.env);
  return requireAuth<{ Bindings: Env; Variables: AuthVariables }>(authVerifier)(c, next);
});

createRoomRoutes.get("/", listRooms);
createRoomRoutes.get("", listRooms);
createRoomRoutes.post("/", createRoom);
createRoomRoutes.post("", createRoom);
createRoomRoutes.post("/join", joinRoom);
createRoomRoutes.patch("/:roomId/settings", updateRoomSettings);

async function listRooms(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!(await hasCompletedProfile(c))) {
    return c.json({ error: "Profile setup is required" }, 403);
  }

  const rows = await db
    .select({
      room: rooms,
      membership: roomMembers,
      settings: roomUserSettings
    })
    .from(roomMembers)
    .innerJoin(rooms, eq(roomMembers.roomId, rooms.id))
    .leftJoin(roomUserSettings, and(eq(roomUserSettings.roomId, rooms.id), eq(roomUserSettings.userId, user.id)))
    .where(eq(roomMembers.userId, user.id));

  if (rows.length === 0) {
    return c.json({ rooms: [] });
  }

  const roomIds = rows.map((row) => row.room.id);
  const memberCounts = await db
    .select({
      roomId: roomMembers.roomId,
      value: count(roomMembers.id)
    })
    .from(roomMembers)
    .where(inArray(roomMembers.roomId, roomIds))
    .groupBy(roomMembers.roomId);
  const countsByRoomId = new Map(memberCounts.map((row) => [row.roomId, Number(row.value)]));
  const overlayRows = await db
    .select({
      personalRoomId: roomOverlays.personalRoomId,
      overlayRoomId: roomOverlays.overlayRoomId
    })
    .from(roomOverlays)
    .where(and(eq(roomOverlays.userId, user.id), inArray(roomOverlays.personalRoomId, roomIds)));
  const overlaysByRoomId = new Map<string, string[]>();

  for (const row of overlayRows) {
    overlaysByRoomId.set(row.personalRoomId, [...(overlaysByRoomId.get(row.personalRoomId) ?? []), row.overlayRoomId]);
  }

  return c.json({
    rooms: rows.map((row) =>
      toRoomResponse(
        row.room,
        countsByRoomId.get(row.room.id) ?? 1,
        row.membership,
        row.settings?.color ?? defaultRoomColor,
        overlaysByRoomId.get(row.room.id) ?? []
      )
    )
  });
}

async function createRoom(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const body = createRoomSchema.safeParse(await readJson(c.req.raw));

  if (!body.success) {
    return c.json({ error: "Invalid room request" }, 400);
  }

  const name = body.data.name.trim();
  const color = body.data.color ?? defaultRoomColor;

  if (!name) {
    return c.json({ error: "Room name is required" }, 400);
  }

  if (!(await hasCompletedProfile(c))) {
    return c.json({ error: "Profile setup is required" }, 403);
  }

  const db = createDb(c.env);
  const sql = neon(c.env.DATABASE_URL);
  const user = c.get("user");

  for (let attempt = 0; attempt < maxInviteCodeAttempts; attempt += 1) {
    const inviteCode = createInviteCode();

    try {
      const [row] = await sql`
        with new_room as (
          insert into rooms (name, invite_code, created_by_user_id)
          values (${name}, ${inviteCode}, ${user.id})
          returning id, name, invite_code, created_by_user_id, created_at, updated_at
        ),
        new_membership as (
          insert into room_members (room_id, user_id)
          select id, ${user.id} from new_room
          returning id, room_id, user_id, joined_at, created_by_invite_code
        ),
        new_settings as (
          insert into room_user_settings (room_id, user_id, color)
          select id, ${user.id}, ${color} from new_room
          on conflict (room_id, user_id) do nothing
        )
        select
          new_room.id as room_id,
          new_room.name as room_name,
          new_room.invite_code,
          new_room.created_by_user_id,
          new_room.created_at as room_created_at,
          new_room.updated_at as room_updated_at,
          new_membership.id as membership_id,
          new_membership.room_id as membership_room_id,
          new_membership.user_id as membership_user_id,
          new_membership.joined_at as membership_joined_at,
          new_membership.created_by_invite_code
        from new_room
        cross join new_membership
      ` as RawRoomMutationRow[];

      if (!row) {
        return c.json({ error: "Failed to create room" }, 500);
      }

      return c.json({ room: toRoomMutationResponse(row, 1, color) }, 201);
    } catch (error) {
      if (isInviteCodeCollision(error) && attempt < maxInviteCodeAttempts - 1) {
        continue;
      }

      throw error;
    }
  }

  return c.json({ error: "Could not generate an invite code" }, 500);
}

async function joinRoom(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const body = joinRoomSchema.safeParse(await readJson(c.req.raw));

  if (!body.success) {
    return c.json({ error: "Invalid invite request" }, 400);
  }

  const inviteCode = normalizeInviteCode(body.data.inviteCode);

  if (!isInviteCodeFormat(inviteCode)) {
    return c.json({ error: "Invite code must be 8 characters" }, 400);
  }

  if (!(await hasCompletedProfile(c))) {
    return c.json({ error: "Profile setup is required" }, 403);
  }

  const db = createDb(c.env);
  const sql = neon(c.env.DATABASE_URL);
  const user = c.get("user");
  const [row] = await sql`
    with target_room as (
      select id, name, invite_code, created_by_user_id, created_at, updated_at
      from rooms
      where invite_code = ${inviteCode}
      limit 1
    ),
    inserted_membership as (
      insert into room_members (room_id, user_id, created_by_invite_code)
      select id, ${user.id}, ${inviteCode} from target_room
      on conflict (room_id, user_id) do nothing
      returning id, room_id, user_id, joined_at, created_by_invite_code
    ),
    resolved_membership as (
      select id, room_id, user_id, joined_at, created_by_invite_code from inserted_membership
      union all
      select room_members.id, room_members.room_id, room_members.user_id, room_members.joined_at, room_members.created_by_invite_code
      from room_members
      inner join target_room on room_members.room_id = target_room.id
      where room_members.user_id = ${user.id}
        and not exists (select 1 from inserted_membership)
      limit 1
    ),
    new_settings as (
      insert into room_user_settings (room_id, user_id)
      select id, ${user.id} from target_room
      on conflict (room_id, user_id) do nothing
    )
    select
      target_room.id as room_id,
      target_room.name as room_name,
      target_room.invite_code,
      target_room.created_by_user_id,
      target_room.created_at as room_created_at,
      target_room.updated_at as room_updated_at,
      resolved_membership.id as membership_id,
      resolved_membership.room_id as membership_room_id,
      resolved_membership.user_id as membership_user_id,
      resolved_membership.joined_at as membership_joined_at,
      resolved_membership.created_by_invite_code
    from target_room
    inner join resolved_membership on true
  ` as RawRoomMutationRow[];

  if (!row) {
    return c.json({ error: "Please check the invite code and try again" }, 404);
  }

  const memberCount = await getRoomMemberCount(c, row.room_id);
  return c.json({ room: toRoomMutationResponse(row, memberCount, defaultRoomColor) });
}

async function updateRoomSettings(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const body = updateRoomSettingsSchema.safeParse(await readJson(c.req.raw));

  if (!body.success) {
    return c.json({ error: "Invalid room settings request" }, 400);
  }

  const roomId = c.req.param("roomId");

  if (!roomId) {
    return c.json({ error: "Room id is required" }, 400);
  }

  const db = createDb(c.env);
  const sql = neon(c.env.DATABASE_URL);
  const user = c.get("user");

  const [membership] = await db
    .select({ id: roomMembers.id })
    .from(roomMembers)
    .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, user.id)))
    .limit(1);

  if (!membership) {
    return c.json({ error: "Room access is required" }, 403);
  }

  const memberCount = await getRoomMemberCount(c, roomId);

  if (body.data.color) {
    await sql`
      insert into room_user_settings (room_id, user_id, color, updated_at)
      values (${roomId}, ${user.id}, ${body.data.color}, now())
      on conflict (room_id, user_id)
      do update set color = excluded.color, updated_at = now()
    `;
  }

  if (body.data.overlayRoomIds) {
    if (memberCount !== 1) {
      return c.json({ error: "Overlay is only available in solo rooms" }, 400);
    }

    const overlayRoomIds = Array.from(new Set(body.data.overlayRoomIds)).filter((overlayRoomId) => overlayRoomId !== roomId);

    if (overlayRoomIds.length > 0) {
      const accessibleRows = await db
        .select({ roomId: roomMembers.roomId })
        .from(roomMembers)
        .where(and(eq(roomMembers.userId, user.id), inArray(roomMembers.roomId, overlayRoomIds)));
      const accessibleIds = new Set(accessibleRows.map((row) => row.roomId));

      if (accessibleIds.size !== overlayRoomIds.length) {
        return c.json({ error: "Overlay rooms must be accessible" }, 400);
      }
    }

    await sql`
      delete from room_overlays
      where user_id = ${user.id}
        and personal_room_id = ${roomId}
    `;

    for (const overlayRoomId of overlayRoomIds) {
      await sql`
        insert into room_overlays (user_id, personal_room_id, overlay_room_id)
        values (${user.id}, ${roomId}, ${overlayRoomId})
        on conflict (user_id, personal_room_id, overlay_room_id) do nothing
      `;
    }
  }

  const [roomRow] = await db.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
  const [membershipRow] = await db
    .select()
    .from(roomMembers)
    .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, user.id)))
    .limit(1);
  const [settingsRow] = await db
    .select({ color: roomUserSettings.color })
    .from(roomUserSettings)
    .where(and(eq(roomUserSettings.roomId, roomId), eq(roomUserSettings.userId, user.id)))
    .limit(1);
  const overlayRows = await db
    .select({ overlayRoomId: roomOverlays.overlayRoomId })
    .from(roomOverlays)
    .where(and(eq(roomOverlays.userId, user.id), eq(roomOverlays.personalRoomId, roomId)));

  if (!roomRow || !membershipRow) {
    return c.json({ error: "Room not found" }, 404);
  }

  return c.json({
    room: toRoomResponse(
      roomRow,
      memberCount,
      membershipRow,
      settingsRow?.color ?? defaultRoomColor,
      overlayRows.map((row) => row.overlayRoomId)
    )
  });
}

async function hasCompletedProfile(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const db = createDb(c.env);
  const [profile] = await db
    .select({ setupCompletedAt: userProfiles.setupCompletedAt })
    .from(userProfiles)
    .where(eq(userProfiles.userId, c.get("user").id))
    .limit(1);

  return Boolean(profile?.setupCompletedAt);
}

async function getRoomMemberCount(c: Context<{ Bindings: Env; Variables: AuthVariables }>, roomId: string) {
  const db = createDb(c.env);
  const [row] = await db
    .select({ value: count(roomMembers.id) })
    .from(roomMembers)
    .where(eq(roomMembers.roomId, roomId));

  return Number(row?.value ?? 0);
}

function toRoomResponse(
  room: RoomRow,
  memberCount: number,
  membership: RoomMemberRow,
  color = defaultRoomColor,
  overlayRoomIds: string[] = []
) {
  return {
    id: room.id,
    name: room.name,
    inviteCode: room.inviteCode,
    memberCount,
    color,
    overlayRoomIds,
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
    currentUserMembership: {
      id: membership.id,
      roomId: membership.roomId,
      userId: membership.userId,
      joinedAt: membership.joinedAt.toISOString(),
      createdByInviteCode: membership.createdByInviteCode
    }
  };
}

function toRoomMutationResponse(row: RawRoomMutationRow, memberCount: number, color: string) {
  return {
    id: row.room_id,
    name: row.room_name,
    inviteCode: row.invite_code,
    memberCount,
    color,
    overlayRoomIds: [],
    createdAt: toIsoString(row.room_created_at),
    updatedAt: toIsoString(row.room_updated_at),
    currentUserMembership: {
      id: row.membership_id,
      roomId: row.membership_room_id,
      userId: row.membership_user_id,
      joinedAt: toIsoString(row.membership_joined_at),
      createdByInviteCode: row.created_by_invite_code
    }
  };
}

function toIsoString(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function createInviteCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, (byte) => inviteCodeAlphabet[byte % inviteCodeAlphabet.length] ?? "A").join("");
}

function normalizeInviteCode(value: string) {
  return value.replace(/[\s-]/g, "").toUpperCase();
}

function isInviteCodeFormat(value: string) {
  return /^[A-Z0-9]{8}$/.test(value);
}

function isInviteCodeCollision(error: unknown) {
  if (typeof error !== "object" || error === null) return false;

  const candidate = error as { code?: unknown; constraint?: unknown; message?: unknown };

  return (
    candidate.code === "23505" ||
    candidate.constraint === "rooms_invite_code_idx" ||
    String(candidate.message ?? "").includes("rooms_invite_code_idx")
  );
}

async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
