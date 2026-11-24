-- WP2-A2 preparation only: this migration does not enforce operational permissions.
-- Coordinate with WP2-A3 enforcement; old application versions ignore managed mode.
-- Apply atomically through the approved migrator. Existing groups receive legacy;
-- only subsequent inserts use the final leader_managed default.
ALTER TABLE "group_members" ADD COLUMN "can_manage_tasks" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "group_members" ADD COLUMN "can_submit_pdfs" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "group_members" ADD COLUMN "can_send_messages" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "research_groups" ADD COLUMN "permission_mode" varchar(20) DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE "research_groups" ADD COLUMN "leader_member_id" integer;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_group_id_id_unique" UNIQUE("group_id","id");--> statement-breakpoint
ALTER TABLE "research_groups" ADD CONSTRAINT "research_groups_leader_member_group_fk" FOREIGN KEY ("id","leader_member_id") REFERENCES "public"."group_members"("group_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_groups" ADD CONSTRAINT "research_groups_permission_mode_check" CHECK ("research_groups"."permission_mode" in ('legacy', 'leader_managed'));--> statement-breakpoint
ALTER TABLE "research_groups" ALTER COLUMN "permission_mode" SET DEFAULT 'leader_managed';
