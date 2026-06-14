CREATE TABLE "rooms" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "invite_code" text NOT NULL,
  "created_by_user_id" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "rooms_created_by_user_id_user_id_fk"
    FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE cascade
);

CREATE TABLE "room_members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "room_id" uuid NOT NULL,
  "user_id" text NOT NULL,
  "joined_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by_invite_code" text,
  CONSTRAINT "room_members_room_id_rooms_id_fk"
    FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade,
  CONSTRAINT "room_members_user_id_user_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade
);

CREATE TABLE "room_user_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "room_id" uuid NOT NULL,
  "user_id" text NOT NULL,
  "color" text DEFAULT '#c86f4f' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "room_user_settings_room_id_rooms_id_fk"
    FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade,
  CONSTRAINT "room_user_settings_user_id_user_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade
);

CREATE UNIQUE INDEX "rooms_invite_code_idx" ON "rooms" USING btree ("invite_code");
CREATE INDEX "rooms_created_by_user_id_idx" ON "rooms" USING btree ("created_by_user_id");

CREATE UNIQUE INDEX "room_members_room_id_user_id_idx" ON "room_members" USING btree ("room_id", "user_id");
CREATE INDEX "room_members_user_id_idx" ON "room_members" USING btree ("user_id");
CREATE INDEX "room_members_room_id_idx" ON "room_members" USING btree ("room_id");

CREATE UNIQUE INDEX "room_user_settings_room_id_user_id_idx" ON "room_user_settings" USING btree ("room_id", "user_id");
CREATE INDEX "room_user_settings_user_id_idx" ON "room_user_settings" USING btree ("user_id");
CREATE INDEX "room_user_settings_room_id_idx" ON "room_user_settings" USING btree ("room_id");
