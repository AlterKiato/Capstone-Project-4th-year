CREATE TABLE "announcement_targets" (
	"id" serial PRIMARY KEY NOT NULL,
	"announcement_id" integer NOT NULL,
	"role_id" integer,
	"section_id" integer,
	"strand" varchar(50),
	CONSTRAINT "announcement_target_shape_check" CHECK (num_nonnulls("announcement_targets"."role_id", "announcement_targets"."section_id", "announcement_targets"."strand") = 1)
);
--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"author_id" integer NOT NULL,
	"request_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"message" text NOT NULL,
	"audience_mode" varchar(10) NOT NULL,
	"school_year" varchar(20),
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "announcements_content_check" CHECK (char_length(btrim("announcements"."title")) between 1 and 200 and char_length(btrim("announcements"."message")) between 1 and 10000),
	CONSTRAINT "announcements_revision_check" CHECK ("announcements"."revision" >= 0),
	CONSTRAINT "announcements_audience_check" CHECK (("announcements"."audience_mode" in ('everyone','roles') and "announcements"."school_year" is null) or ("announcements"."audience_mode" in ('strands','sections') and "announcements"."school_year" is not null))
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "announcement_id" integer;--> statement-breakpoint
ALTER TABLE "announcement_targets" ADD CONSTRAINT "announcement_targets_announcement_id_announcements_id_fk" FOREIGN KEY ("announcement_id") REFERENCES "public"."announcements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement_targets" ADD CONSTRAINT "announcement_targets_role_id_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."role"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement_targets" ADD CONSTRAINT "announcement_targets_section_id_academic_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."academic_sections"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "announcement_target_role_unique" ON "announcement_targets" USING btree ("announcement_id","role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "announcement_target_section_unique" ON "announcement_targets" USING btree ("announcement_id","section_id");--> statement-breakpoint
CREATE UNIQUE INDEX "announcement_target_strand_unique" ON "announcement_targets" USING btree ("announcement_id","strand");--> statement-breakpoint
CREATE INDEX "announcement_target_role_idx" ON "announcement_targets" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "announcement_target_section_idx" ON "announcement_targets" USING btree ("section_id");--> statement-breakpoint
CREATE UNIQUE INDEX "announcements_request_unique" ON "announcements" USING btree ("author_id","request_id");--> statement-breakpoint
CREATE INDEX "announcements_feed_idx" ON "announcements" USING btree ("published_at","id") WHERE "announcements"."archived_at" is null;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_announcement_id_announcements_id_fk" FOREIGN KEY ("announcement_id") REFERENCES "public"."announcements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notification_announcement_recipient_unique" ON "notifications" USING btree ("announcement_id","user_id");