CREATE TABLE "revision_group_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"action_taken" text DEFAULT '' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_by" integer NOT NULL,
	"updated_by" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"frozen_by_submission_id" integer,
	CONSTRAINT "revision_group_responses_item_unique" UNIQUE("item_id"),
	CONSTRAINT "revision_group_responses_action_check" CHECK (char_length("revision_group_responses"."action_taken") <= 2000),
	CONSTRAINT "revision_group_responses_revision_check" CHECK ("revision_group_responses"."revision" > 0)
);
--> statement-breakpoint
ALTER TABLE "task_notes" ADD COLUMN "revision_submission_id" integer;--> statement-breakpoint
ALTER TABLE "task_notes" ADD COLUMN "revision_item_id" integer;--> statement-breakpoint
ALTER TABLE "revision_group_responses" ADD CONSTRAINT "revision_group_responses_item_id_revision_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."revision_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_group_responses" ADD CONSTRAINT "revision_group_responses_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_group_responses" ADD CONSTRAINT "revision_group_responses_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision_group_responses" ADD CONSTRAINT "revision_group_responses_frozen_by_submission_id_submissions_id_fk" FOREIGN KEY ("frozen_by_submission_id") REFERENCES "public"."submissions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "revision_group_responses_frozen_idx" ON "revision_group_responses" USING btree ("frozen_by_submission_id");--> statement-breakpoint
CREATE INDEX "revision_group_responses_creator_idx" ON "revision_group_responses" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "revision_group_responses_editor_idx" ON "revision_group_responses" USING btree ("updated_by");--> statement-breakpoint
ALTER TABLE "task_notes" ADD CONSTRAINT "task_notes_revision_item_id_revision_items_id_fk" FOREIGN KEY ("revision_item_id") REFERENCES "public"."revision_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_notes" ADD CONSTRAINT "task_notes_revision_submission_paper_fk" FOREIGN KEY ("revision_submission_id","paper_id") REFERENCES "public"."submissions"("id","paper_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_notes_revision_submission_idx" ON "task_notes" USING btree ("revision_submission_id","paper_id");--> statement-breakpoint
CREATE INDEX "task_notes_revision_item_idx" ON "task_notes" USING btree ("revision_item_id");--> statement-breakpoint
ALTER TABLE "task_notes" ADD CONSTRAINT "task_notes_revision_scope_check" CHECK ("task_notes"."revision_item_id" is null or "task_notes"."revision_submission_id" is not null);