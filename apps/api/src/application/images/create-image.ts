import type { NewImageAsset } from "@/domain/images/image-asset";
import type { ImageRepository } from "./image-repository";
import type { ObjectStorage } from "./object-storage";
import { createId } from "@/shared/id";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export class CreateImageUseCase {
  constructor(
    private readonly images: ImageRepository,
    private readonly storage: ObjectStorage
  ) {}

  async execute(input: NewImageAsset) {
    if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
      throw new Error("Unsupported image type");
    }

    if (input.size > MAX_IMAGE_BYTES) {
      throw new Error("Image is too large");
    }

    const extension = extensionForMimeType(input.mimeType);
    const key = `${input.userId}/${createId()}${extension}`;

    await this.storage.put({
      key,
      body: input.body,
      contentType: input.mimeType
    });

    return this.images.create({
      userId: input.userId,
      r2Key: key,
      url: this.storage.publicUrl(key),
      mimeType: input.mimeType,
      size: input.size
    });
  }
}

function extensionForMimeType(mimeType: string) {
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  return ".jpg";
}
