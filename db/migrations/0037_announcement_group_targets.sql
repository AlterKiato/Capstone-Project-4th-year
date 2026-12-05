ALTER TABLE "announcement_targets" DROP CONSTRAINT "announcement_target_shape_check";--> statement-breakpoint
ALTER TABLE "announcements" DROP CONSTRAINT "announcements_audience_check";--> statement-breakpoint
ALTER TABLE "announcement_targets" ADD COLUMN "group_id" integer;--> statement-breakpoint
ALTER TABLE "announcement_targets" ADD CONSTRAINT "announcement_targets_group_id_research_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."research_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "announcement_target_group_unique" ON "announcement_targets" USING btree ("announcement_id","group_id");--> statement-breakpoint
CREATE INDEX "announcement_target_group_idx" ON "announcement_targets" USING btree ("group_id");--> statement-breakpoint
ALTER TABLE "announcement_targets" ADD CONSTRAINT "announcement_target_shape_check" CHECK (num_nonnulls("announcement_targets"."role_id", "announcement_targets"."section_id", "announcement_targets"."strand", "announcement_targets"."group_id") = 1);--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_audience_check" CHECK (("announcements"."audience_mode" in ('everyone','roles','groups') and "announcements"."school_year" is null) or ("announcements"."audience_mode" in ('strands','sections') and "announcements"."school_year" is not null));