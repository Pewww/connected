CREATE TABLE "calendar_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "room_id" uuid NOT NULL,
  "creator_user_id" text NOT NULL,
  "title" text NOT NULL,
  "description" text,
  "start_at" timestamp with time zone NOT NULL,
  "end_at" timestamp with time zone NOT NULL,
  "all_day" boolean DEFAULT false NOT NULL,
  "timezone" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone,
  CONSTRAINT "calendar_events_room_id_rooms_id_fk"
    FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade,
  CONSTRAINT "calendar_events_creator_user_id_user_id_fk"
    FOREIGN KEY ("creator_user_id") REFERENCES "public"."user"("id") ON DELETE cascade
);

CREATE TABLE "event_recurrences" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL,
  "frequency" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_recurrences_event_id_calendar_events_id_fk"
    FOREIGN KEY ("event_id") REFERENCES "public"."calendar_events"("id") ON DELETE cascade
);

CREATE TABLE "event_reminders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL,
  "preset" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_reminders_event_id_calendar_events_id_fk"
    FOREIGN KEY ("event_id") REFERENCES "public"."calendar_events"("id") ON DELETE cascade
);

CREATE TABLE "room_overlays" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL,
  "personal_room_id" uuid NOT NULL,
  "overlay_room_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "room_overlays_user_id_user_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade,
  CONSTRAINT "room_overlays_personal_room_id_rooms_id_fk"
    FOREIGN KEY ("personal_room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade,
  CONSTRAINT "room_overlays_overlay_room_id_rooms_id_fk"
    FOREIGN KEY ("overlay_room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade
);

CREATE TABLE "notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "recipient_user_id" text NOT NULL,
  "actor_user_id" text NOT NULL,
  "room_id" uuid NOT NULL,
  "event_id" uuid,
  "type" text NOT NULL,
  "read_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "notifications_recipient_user_id_user_id_fk"
    FOREIGN KEY ("recipient_user_id") REFERENCES "public"."user"("id") ON DELETE cascade,
  CONSTRAINT "notifications_actor_user_id_user_id_fk"
    FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE cascade,
  CONSTRAINT "notifications_room_id_rooms_id_fk"
    FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade,
  CONSTRAINT "notifications_event_id_calendar_events_id_fk"
    FOREIGN KEY ("event_id") REFERENCES "public"."calendar_events"("id") ON DELETE cascade
);

CREATE INDEX "calendar_events_room_start_at_idx" ON "calendar_events" USING btree ("room_id", "start_at");
CREATE INDEX "calendar_events_room_end_at_idx" ON "calendar_events" USING btree ("room_id", "end_at");
CREATE INDEX "calendar_events_creator_user_id_idx" ON "calendar_events" USING btree ("creator_user_id");

CREATE UNIQUE INDEX "event_recurrences_event_id_idx" ON "event_recurrences" USING btree ("event_id");
CREATE INDEX "event_reminders_event_id_idx" ON "event_reminders" USING btree ("event_id");

CREATE UNIQUE INDEX "room_overlays_user_personal_overlay_idx" ON "room_overlays" USING btree ("user_id", "personal_room_id", "overlay_room_id");
CREATE INDEX "room_overlays_user_personal_room_idx" ON "room_overlays" USING btree ("user_id", "personal_room_id");
CREATE INDEX "room_overlays_overlay_room_idx" ON "room_overlays" USING btree ("overlay_room_id");

CREATE INDEX "notifications_recipient_read_created_idx" ON "notifications" USING btree ("recipient_user_id", "read_at", "created_at");
CREATE INDEX "notifications_room_id_idx" ON "notifications" USING btree ("room_id");
CREATE INDEX "notifications_event_id_idx" ON "notifications" USING btree ("event_id");
