import { Hono, type Context } from "hono";
import type { Env } from "@/main/env";
import { CreateImageUseCase } from "@/application/images/create-image";
import { DeleteImageUseCase } from "@/application/images/delete-image";
import { ListImagesUseCase } from "@/application/images/list-images";
import { BetterAuthVerifier } from "@/infrastructure/auth/better-auth-verifier";
import { createDb } from "@/infrastructure/db/client";
import { NeonImageRepository } from "@/infrastructure/db/neon-image-repository";
import { R2ObjectStorage } from "@/infrastructure/storage/r2-object-storage";
import { requireAuth, type AuthVariables } from "@/presentation/middleware/auth";

export const createImageRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

createImageRoutes.use("*", async (c, next) => {
  const authVerifier = new BetterAuthVerifier(c.env);
  return requireAuth<{ Bindings: Env; Variables: AuthVariables }>(authVerifier)(c, next);
});

createImageRoutes.get("/", getImages);
createImageRoutes.get("", getImages);
createImageRoutes.post("/", postImage);
createImageRoutes.post("", postImage);
createImageRoutes.delete("/:id", deleteImageRoute);

async function getImages(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const imageRepository = new NeonImageRepository(createDb(c.env));
  const listImages = new ListImagesUseCase(imageRepository);

  const user = c.get("user");
  const images = await listImages.execute(user.id);
  return c.json({ images });
}

async function postImage(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const imageRepository = new NeonImageRepository(createDb(c.env));
  const storage = new R2ObjectStorage(c.env.IMAGES_BUCKET, c.env.R2_PUBLIC_BASE_URL);
  const createImage = new CreateImageUseCase(imageRepository, storage);
  const user = c.get("user");
  const body = await c.req.parseBody();
  const file = body.file;

  if (!(file instanceof File)) {
    return c.json({ error: "Missing image file" }, 400);
  }

  const image = await createImage.execute({
    userId: user.id,
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
    body: await file.arrayBuffer()
  });

  return c.json({ image }, 201);
}

async function deleteImageRoute(c: Context<{ Bindings: Env; Variables: AuthVariables }>) {
  const imageId = c.req.param("id");

  if (!imageId) {
    return c.json({ error: "Missing image id" }, 400);
  }

  const imageRepository = new NeonImageRepository(createDb(c.env));
  const storage = new R2ObjectStorage(c.env.IMAGES_BUCKET, c.env.R2_PUBLIC_BASE_URL);
  const deleteImage = new DeleteImageUseCase(imageRepository, storage);

  await deleteImage.execute({
    imageId,
    userId: c.get("user").id
  });

  return c.body(null, 204);
}
