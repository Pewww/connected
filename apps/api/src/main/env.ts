export interface Env {
  DATABASE_URL: string;
  IMAGES_BUCKET: R2Bucket;
  R2_PUBLIC_BASE_URL?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_API_KEY?: string;
  TRUSTED_ORIGINS?: string;
}
