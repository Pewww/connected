import type { ObjectStorage, PutObjectInput } from "@/application/images/object-storage";

export class R2ObjectStorage implements ObjectStorage {
  constructor(
    private readonly bucket: R2Bucket,
    private readonly publicBaseUrl?: string
  ) {}

  async put(input: PutObjectInput): Promise<void> {
    await this.bucket.put(input.key, input.body, {
      httpMetadata: {
        contentType: input.contentType
      }
    });
  }

  async delete(key: string): Promise<void> {
    await this.bucket.delete(key);
  }

  publicUrl(key: string): string | null {
    if (!this.publicBaseUrl) return null;
    return `${this.publicBaseUrl.replace(/\/$/, "")}/${key}`;
  }
}
