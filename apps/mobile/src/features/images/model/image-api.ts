import type { ImageAsset } from "@/entities/image/model";
import { apiRequest } from "@/shared/api/api-client";

export async function listImages() {
  return apiRequest<{ images: ImageAsset[] }>("/api/images");
}

export async function uploadImage(input: { uri: string; fileName: string; mimeType: string }) {
  const data = new FormData();
  data.append("file", {
    uri: input.uri,
    name: input.fileName,
    type: input.mimeType
  } as unknown as Blob);

  return apiRequest<{ image: ImageAsset }>("/api/images", {
    method: "POST",
    body: data
  });
}

export async function deleteImage(id: string) {
  return apiRequest<void>(`/api/images/${id}`, {
    method: "DELETE"
  });
}
