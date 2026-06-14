CREATE TYPE "profile_display_preference" AS ENUM ('name', 'nickname');
CREATE TYPE "profile_avatar_type" AS ENUM ('initials', 'photo');

CREATE TABLE "user_profiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL,
  "name" text NOT NULL,
  "nickname" text,
  "display_preference" "profile_display_preference" DEFAULT 'nickname' NOT NULL,
  "avatar_type" "profile_avatar_type" DEFAULT 'initials' NOT NULL,
  "avatar_key" text,
  "avatar_url" text,
  "avatar_mime_type" text,
  "avatar_size" integer,
  "avatar_color" text NOT NULL,
  "setup_completed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "user_profiles_user_id_user_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade
);

CREATE UNIQUE INDEX "user_profiles_user_id_idx" ON "user_profiles" USING btree ("user_id");
