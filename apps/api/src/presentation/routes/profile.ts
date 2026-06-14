import { eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { z } from "zod";
import type { Env } from "@/main/env";
import { BetterAuthVerifier } from "@/infrastructure/auth/better-auth-verifier";
import { createDb } from "@/infrastructure/db/client";
import { userProfiles, type UserProfileRow } from "@/infrastructure/db/schema";
import { R2ObjectStorage } from "@/infrastructure/storage/r2-object-storage";
import { requireAuth, type AuthVariables } from "@/presentation/middleware/auth";

const avatarInputSchema = z.object({
  type: z.literal("photo"),
  key: z.string().min(1),
  url: z.string().nullable().optional(),
  mimeType: z.string().min(1),
  size: z.number().int().nonnegative()
});

const saveProfileSchema = z.object({
  name: z.string(),
  nickname: z.string(),
  displayPreference: z.enum(["name", "nickname"]),
  avatar: avatarInputSchema.optional().nullable()
});

const defaultAvatarColor = "#c86f4f";
const avatarColors = [defaultAvatarColor, "#dca548", "#8fa78c", "#86a9b8", "#6d5041"];

export const createProfileRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

createProfileRoutes.get("/avatar-file/:userId/:fileName", getProfileAvatarFile);

createProfileRoutes.use("*", async (c, next) => {
  const authVerifier = new BetterAuthVerifier(c.env);
  return requireAuth<{ Bindings: Env; Variables: AuthVariables }>(authVerifier)(c, next);
});

createProfileRoutes.get("/", getProfile);
createProfileRoutes.get("", getProfile);
createProfileRoutes.post("/", saveProfile);
createProfileRoutes.post("", saveProfile);
createProfileRoutes.post("/avatar", uploadProfileAvatar);

async function getProfile(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const db = createDb(c.env);
  const [row] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, c.get("user").id))
    .limit(1);

  return c.json({ profile: row ? toUserProfile(row) : null });
}

async function saveProfile(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const body = saveProfileSchema.safeParse(await readJson(c.req.raw));

  if (!body.success) {
    return c.json({ error: "Invalid profile request" }, 400);
  }

  const user = c.get("user");
  const name = body.data.name.trim();

  const nickname = body.data.nickname.trim();

  if (!name || !nickname) {
    return c.json({ error: "Name and nickname are required" }, 400);
  }

  const now = new Date();
  const db = createDb(c.env);
  const storage = new R2ObjectStorage(c.env.IMAGES_BUCKET, c.env.R2_PUBLIC_BASE_URL);
  const [existingProfile] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, user.id))
    .limit(1);

  const displayPreference = body.data.displayPreference;
  const avatarColor = existingProfile?.avatarColor ?? pickAvatarColor(user.id);
  const avatar = body.data.avatar;
  const savedAvatarKey = avatar?.type === "photo" ? avatar.key : null;

  if (existingProfile?.avatarKey && existingProfile.avatarKey !== savedAvatarKey) {
    await storage.delete(existingProfile.avatarKey);
  }

  const [row] = await db
    .insert(userProfiles)
    .values({
      userId: user.id,
      name,
      nickname,
      displayPreference,
      avatarType: avatar?.type ?? "initials",
      avatarKey: avatar?.key ?? null,
      avatarUrl: avatar?.url ?? null,
      avatarMimeType: avatar?.mimeType ?? null,
      avatarSize: avatar?.size ?? null,
      avatarColor,
      setupCompletedAt: now,
      updatedAt: now
    })
    .onConflictDoUpdate({
      target: userProfiles.userId,
      set: {
        name,
        nickname,
        displayPreference,
        avatarType: avatar?.type ?? "initials",
        avatarKey: avatar?.key ?? null,
        avatarUrl: avatar?.url ?? null,
        avatarMimeType: avatar?.mimeType ?? null,
        avatarSize: avatar?.size ?? null,
        avatarColor,
        setupCompletedAt: now,
        updatedAt: now
      }
    })
    .returning();

  if (!row) {
    return c.json({ error: "Failed to save profile" }, 500);
  }

  return c.json({ profile: toUserProfile(row) });
}

async function uploadProfileAvatar(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const body = await c.req.parseBody();
  const file = body.file;

  if (!(file instanceof File)) {
    return c.json({ error: "Missing avatar file" }, 400);
  }

  if (!file.type.startsWith("image/")) {
    return c.json({ error: "Avatar must be an image" }, 400);
  }

  const user = c.get("user");
  const storage = new R2ObjectStorage(c.env.IMAGES_BUCKET, c.env.R2_PUBLIC_BASE_URL);
  const key = `avatars/${user.id}/${crypto.randomUUID()}-${sanitizeFileName(file.name)}`;

  await storage.put({
    key,
    body: await file.arrayBuffer(),
    contentType: file.type
  });

  const url = storage.publicUrl(key) ?? createAvatarFileUrl(c, user.id, key);

  return c.json(
    {
      avatar: {
        type: "photo" as const,
        key,
        url,
        mimeType: file.type,
        size: file.size
      }
    },
    201
  );
}

async function getProfileAvatarFile(c: Context<{ Bindings: Env }>) {
  const userId = c.req.param("userId");
  const fileName = c.req.param("fileName");

  if (!userId || !fileName) {
    return c.json({ error: "Missing avatar key" }, 400);
  }

  const object = await c.env.IMAGES_BUCKET.get(`avatars/${userId}/${fileName}`);

  if (!object) {
    return c.json({ error: "Avatar not found" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("ETag", object.httpEtag);

  return c.body(object.body, 200, Object.fromEntries(headers.entries()));
}

function toUserProfile(row: UserProfileRow) {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    nickname: row.nickname,
    displayPreference: row.displayPreference,
    avatar: {
      type: row.avatarType,
      key: row.avatarKey,
      url: row.avatarUrl,
      mimeType: row.avatarMimeType,
      size: row.avatarSize,
      color: row.avatarColor
    },
    setupCompletedAt: row.setupCompletedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

function pickAvatarColor(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return avatarColors[hash % avatarColors.length] ?? defaultAvatarColor;
}

function sanitizeFileName(fileName: string) {
  const sanitized = fileName.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  return sanitized || "avatar";
}

function createAvatarFileUrl(c: Context, userId: string, key: string) {
  const fileName = key.split("/").at(-1) ?? "avatar";
  const origin = new URL(c.req.url).origin;

  return `${origin}/api/profile/avatar-file/${encodeURIComponent(userId)}/${encodeURIComponent(fileName)}`;
}

async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
