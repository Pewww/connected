export interface PutObjectInput {
  key: string;
  body: ArrayBuffer;
  contentType: string;
}

export interface ObjectStorage {
  put(input: PutObjectInput): Promise<void>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): string | null;
}
