import type { ImageAsset } from "@/domain/images/image-asset";

export interface CreateImageRecordInput {
  userId: string;
  r2Key: string;
  url: string | null;
  mimeType: string;
  size: number;
}

export interface ImageRepository {
  create(input: CreateImageRecordInput): Promise<ImageAsset>;
  listByUser(userId: string): Promise<ImageAsset[]>;
  findById(id: string): Promise<ImageAsset | null>;
  deleteById(id: string): Promise<void>;
}
