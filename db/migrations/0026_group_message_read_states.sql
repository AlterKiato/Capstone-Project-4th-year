-- Block authorization and message mutations for the fixed rollout snapshot.
LOCK TABLE users, main_adviser_designation, research_groups, group_members, research_papers, submissions, co_adviser_review_assignments, group_messages IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
ALTER TABLE "group_messages" ADD CONSTRAINT "group_messages_group_id_id_unique" UNIQUE("group_id","id");
--> statement-breakpoint
CREATE TABLE "group_message_read_states" (
	"user_id" integer NOT NULL,
	"group_id" integer NOT NULL,
	"last_read_message_id" integer,
	"updated_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "group_message_read_states_user_id_group_id_pk" PRIMARY KEY("user_id","group_id"),
	CONSTRAINT "group_message_read_states_position_check" CHECK ("group_message_read_states"."last_read_message_id" is null or "group_message_read_states"."last_read_message_id" > 0)
);
--> statement-breakpoint
ALTER TABLE "group_message_read_states" ADD CONSTRAINT "group_message_read_states_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_message_read_states" ADD CONSTRAINT "group_message_read_states_group_id_research_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."research_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_message_read_states" ADD CONSTRAINT "group_message_read_states_position_fk" FOREIGN KEY ("group_id","last_read_message_id") REFERENCES "public"."group_messages"("group_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "group_message_read_states_group_idx" ON "group_message_read_states" USING btree ("group_id");--> statement-breakpoint

--> statement-breakpoint
INSERT INTO group_message_read_states (user_id,group_id,last_read_message_id)
SELECT recipient.id,research_groups.id,(SELECT max(m.id) FROM group_messages m WHERE m.group_id=research_groups.id)
FROM research_groups CROSS JOIN users recipient WHERE "research_groups"."status" = 'active' and "research_groups"."permission_mode" in ('legacy','leader_managed')
        and exists (select 1 from "users" reader where reader.id = recipient.id and reader.is_active = true and (
            (reader.role_id = 3 and (not reader.email_verification_required or reader.email_verified_at is not null)
                and exists (select 1 from "group_members" where "group_members"."group_id" = "research_groups"."id" and "group_members"."user_id" = reader.id))
            or (reader.role_id = 2 and exists (select 1 from "main_adviser_designation" d inner join "users" main_account on main_account.id = d.main_adviser_id
                where d.id = 1 and main_account.is_active = true and main_account.role_id = 2 and (
                    d.main_adviser_id = reader.id or exists (select 1 from "co_adviser_review_assignments"
                        inner join "submissions" on "submissions"."id" = "co_adviser_review_assignments"."submission_id"
                        inner join "research_papers" on "research_papers"."id" = "submissions"."paper_id"
                        where "research_papers"."group_id" = "research_groups"."id" and "co_adviser_review_assignments"."co_adviser_id" = reader.id
                        and "co_adviser_review_assignments"."state" = 'open' and "submissions"."status" in ('Submitted','Under Review')))))));
