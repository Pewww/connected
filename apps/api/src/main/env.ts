export interface Env {
  DATABASE_URL: string;
  IMAGES_BUCKET: R2Bucket;
  R2_PUBLIC_BASE_URL?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_API_KEY: string;
  BETTER_AUTH_INFRA_API_URL?: string;
  BETTER_AUTH_INFRA_API_TIMEOUT_MS?: string;
  TRUSTED_ORIGINS?: string;
}
