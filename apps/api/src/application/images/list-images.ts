import type { ImageRepository } from "./image-repository";

export class ListImagesUseCase {
  constructor(private readonly images: ImageRepository) {}

  execute(userId: string) {
    return this.images.listByUser(userId);
  }
}
