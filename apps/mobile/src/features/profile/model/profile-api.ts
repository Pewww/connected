import type { DisplayPreference, UploadedProfileAvatar, UserProfile } from "@/entities/profile/model";
import { Platform } from "react-native";
import { apiRequest } from "@/shared/api/api-client";

export interface SaveProfileInput {
  name: string;
  nickname: string;
  displayPreference: DisplayPreference;
  avatar?: UploadedProfileAvatar | null;
}

export async function getProfile() {
  return apiRequest<{ profile: UserProfile | null }>("/api/profile");
}

export async function saveProfile(input: SaveProfileInput) {
  return apiRequest<{ profile: UserProfile }>("/api/profile", {
    method: "POST",
    body: { ...input }
  });
}

export async function uploadProfileAvatar(input: { uri: string; file?: File; fileName: string; mimeType: string }) {
  const data = new FormData();
  const file = Platform.OS === "web" ? await createWebAvatarFile(input) : {
    uri: input.uri,
    name: input.fileName,
    type: input.mimeType
  };

  data.append("file", file as Blob);

  return apiRequest<{ avatar: UploadedProfileAvatar }>("/api/profile/avatar", {
    method: "POST",
    body: data
  });
}

async function createWebAvatarFile(input: { uri: string; file?: File; fileName: string; mimeType: string }) {
  let source: Blob | File | undefined = input.file;

  if (!source) {
    source = await (await fetch(input.uri)).blob();
  }

  const blob = await cropBlobToSquare(source, input.mimeType);

  return new File([blob], input.fileName, {
    type: blob.type || input.mimeType
  });
}

async function cropBlobToSquare(blob: Blob, mimeType: string) {
  const imageUrl = URL.createObjectURL(blob);

  try {
    const image = await loadImage(imageUrl);
    const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
    const sourceX = Math.max(0, Math.floor((image.naturalWidth - sourceSize) / 2));
    const sourceY = Math.max(0, Math.floor((image.naturalHeight - sourceSize) / 2));
    const outputSize = Math.min(sourceSize, 1024);
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;

    const context = canvas.getContext("2d");
    if (!context) return blob;

    context.drawImage(image, sourceX, sourceY, sourceSize, sourceSize, 0, 0, outputSize, outputSize);

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((croppedBlob) => resolve(croppedBlob ?? blob), mimeType, 0.9);
    });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function loadImage(uri: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not prepare the selected avatar."));
    image.src = uri;
  });
}
