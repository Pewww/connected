export interface ImageAsset {
  id: string;
  userId: string;
  r2Key: string;
  url: string | null;
  mimeType: string;
  size: number;
  createdAt: Date;
}

export interface NewImageAsset {
  userId: string;
  fileName: string;
  mimeType: string;
  size: number;
  body: ArrayBuffer;
}
