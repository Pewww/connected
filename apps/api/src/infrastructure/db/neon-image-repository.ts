import { desc, eq } from "drizzle-orm";
import type { ImageAsset } from "@/domain/images/image-asset";
import type { CreateImageRecordInput, ImageRepository } from "@/application/images/image-repository";
import type { DbClient } from "./client";
import { images, type ImageRow } from "./schema";

export class NeonImageRepository implements ImageRepository {
  constructor(private readonly db: DbClient) {}

  async create(input: CreateImageRecordInput): Promise<ImageAsset> {
    const [row] = await this.db
      .insert(images)
      .values(input)
      .returning();

    if (!row) {
      throw new Error("Failed to create image");
    }

    return toImageAsset(row);
  }

  async listByUser(userId: string): Promise<ImageAsset[]> {
    const rows = await this.db
      .select()
      .from(images)
      .where(eq(images.userId, userId))
      .orderBy(desc(images.createdAt));

    return rows.map(toImageAsset);
  }

  async findById(id: string): Promise<ImageAsset | null> {
    const [row] = await this.db.select().from(images).where(eq(images.id, id)).limit(1);
    return row ? toImageAsset(row) : null;
  }

  async deleteById(id: string): Promise<void> {
    await this.db.delete(images).where(eq(images.id, id));
  }
}

function toImageAsset(row: ImageRow): ImageAsset {
  return {
    id: row.id,
    userId: row.userId,
    r2Key: row.r2Key,
    url: row.url,
    mimeType: row.mimeType,
    size: row.size,
    createdAt: row.createdAt
  };
}
