import type { ImageRepository } from "./image-repository";
import type { ObjectStorage } from "./object-storage";

export class DeleteImageUseCase {
  constructor(
    private readonly images: ImageRepository,
    private readonly storage: ObjectStorage
  ) {}

  async execute(input: { imageId: string; userId: string }) {
    const image = await this.images.findById(input.imageId);

    if (!image || image.userId !== input.userId) {
      throw new Error("Image not found");
    }

    await this.storage.delete(image.r2Key);
    await this.images.deleteById(image.id);
  }
}
