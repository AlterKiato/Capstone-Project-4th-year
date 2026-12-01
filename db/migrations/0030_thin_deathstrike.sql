CREATE TABLE "research_milestone_template_requirements" (
	"id" serial PRIMARY KEY NOT NULL,
	"template_id" integer NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"completion_criteria" text DEFAULT '' NOT NULL,
	"verification_type" varchar(20) NOT NULL,
	"display_sequence" integer NOT NULL,
	"baseline_due_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_template_requirements_id_template_unique" UNIQUE("id","template_id"),
	CONSTRAINT "research_milestone_template_requirements_template_sequence_unique" UNIQUE("template_id","display_sequence"),
	CONSTRAINT "research_milestone_template_requirements_title_check" CHECK (char_length("research_milestone_template_requirements"."title") between 1 and 200 and "research_milestone_template_requirements"."title" ~ '[^[:space:]]'),
	CONSTRAINT "research_milestone_template_requirements_sequence_check" CHECK ("research_milestone_template_requirements"."display_sequence" >= 0 and "research_milestone_template_requirements"."display_sequence" <= 999),
	CONSTRAINT "research_milestone_template_requirements_verification_check" CHECK ("research_milestone_template_requirements"."verification_type" in ('manual', 'manuscript'))
);
--> statement-breakpoint
CREATE TABLE "research_milestone_templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"school_year" varchar(20) NOT NULL,
	"lifecycle_state" varchar(20) DEFAULT 'Draft' NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"activated_at" timestamp with time zone,
	"activated_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_milestone_templates_name_check" CHECK (char_length("research_milestone_templates"."name") between 1 and 200 and "research_milestone_templates"."name" ~ '[^[:space:]]'),
	CONSTRAINT "research_milestone_templates_school_year_check" CHECK ("research_milestone_templates"."school_year" ~ '^[1-9][0-9]{3}-[1-9][0-9]{3}$'
        and right("research_milestone_templates"."school_year", 4)::integer = left("research_milestone_templates"."school_year", 4)::integer + 1),
	CONSTRAINT "research_milestone_templates_lifecycle_check" CHECK ("research_milestone_templates"."lifecycle_state" in ('Draft', 'Active', 'Historical')),
	CONSTRAINT "research_milestone_templates_revision_check" CHECK ("research_milestone_templates"."revision" >= 0),
	CONSTRAINT "research_milestone_templates_activation_check" CHECK (("research_milestone_templates"."lifecycle_state" = 'Draft' and "research_milestone_templates"."activated_at" is null and "research_milestone_templates"."activated_by" is null)
        or ("research_milestone_templates"."lifecycle_state" in ('Active', 'Historical') and "research_milestone_templates"."activated_at" is not null and "research_milestone_templates"."activated_by" is not null))
);
--> statement-breakpoint
CREATE TABLE "research_milestone_verification_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"milestone_id" integer NOT NULL,
	"requested_by" integer,
	"state" varchar(20) NOT NULL,
	"notes" text NOT NULL,
	"verification_notes" text,
	"return_reason" text,
	"resolved_by" integer,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"revision" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "research_verification_attempts_id_milestone_unique" UNIQUE("id","milestone_id"),
	CONSTRAINT "research_milestone_verification_attempts_state_check" CHECK ("research_milestone_verification_attempts"."state" in ('Pending', 'Returned', 'Resolved', 'Superseded')),
	CONSTRAINT "research_milestone_verification_attempts_notes_check" CHECK (char_length("research_milestone_verification_attempts"."notes") between 1 and 2000 and "research_milestone_verification_attempts"."notes" ~ '[^[:space:]]'),
	CONSTRAINT "research_milestone_verification_attempts_revision_check" CHECK ("research_milestone_verification_attempts"."revision" >= 0),
	CONSTRAINT "research_milestone_verification_attempts_resolution_check" CHECK ((
        ("research_milestone_verification_attempts"."state" = 'Pending' and "research_milestone_verification_attempts"."requested_by" is not null
            and "research_milestone_verification_attempts"."resolved_by" is null and "research_milestone_verification_attempts"."resolved_at" is null)
        or ("research_milestone_verification_attempts"."state" in ('Returned', 'Superseded') and "research_milestone_verification_attempts"."requested_by" is not null
            and "research_milestone_verification_attempts"."resolved_by" is not null and "research_milestone_verification_attempts"."resolved_at" is not null)
        or ("research_milestone_verification_attempts"."state" = 'Resolved' and "research_milestone_verification_attempts"."resolved_by" is not null and "research_milestone_verification_attempts"."resolved_at" is not null)
    ) and (
        ("research_milestone_verification_attempts"."state" = 'Returned' and "research_milestone_verification_attempts"."return_reason" is not null
            and char_length("research_milestone_verification_attempts"."return_reason") between 1 and 2000 and "research_milestone_verification_attempts"."return_reason" ~ '[^[:space:]]')
        or ("research_milestone_verification_attempts"."state" <> 'Returned' and "research_milestone_verification_attempts"."return_reason" is null)
    ) and (
        ("research_milestone_verification_attempts"."state" = 'Resolved' and "research_milestone_verification_attempts"."verification_notes" is not null
            and char_length("research_milestone_verification_attempts"."verification_notes") between 1 and 2000 and "research_milestone_verification_attempts"."verification_notes" ~ '[^[:space:]]')
        or ("research_milestone_verification_attempts"."state" <> 'Resolved' and "research_milestone_verification_attempts"."verification_notes" is null)
    ))
);
--> statement-breakpoint
ALTER TABLE "research_milestones" DROP CONSTRAINT "research_milestones_verification_check";--> statement-breakpoint
ALTER TABLE "research_papers" ADD COLUMN "milestone_template_id" integer;--> statement-breakpoint
ALTER TABLE "research_papers" ADD COLUMN "milestone_template_assigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "research_papers" ADD COLUMN "milestone_template_revision" integer;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "verification_type" varchar(20) DEFAULT 'manuscript' NOT NULL;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "completion_criteria" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "display_sequence" integer;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "template_id" integer;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "template_requirement_id" integer;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "baseline_due_date" date;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "effective_due_date" date;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "extension_reason" text;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "extended_by" integer;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "extended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD COLUMN "current_manual_attempt_id" integer;--> statement-breakpoint
ALTER TABLE "research_milestone_template_requirements" ADD CONSTRAINT "research_milestone_template_requirements_template_id_research_milestone_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."research_milestone_templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestone_templates" ADD CONSTRAINT "research_milestone_templates_activated_by_users_id_fk" FOREIGN KEY ("activated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestone_verification_attempts" ADD CONSTRAINT "research_milestone_verification_attempts_milestone_id_research_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."research_milestones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestone_verification_attempts" ADD CONSTRAINT "research_milestone_verification_attempts_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestone_verification_attempts" ADD CONSTRAINT "research_milestone_verification_attempts_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "research_milestone_template_requirements_template_id_idx" ON "research_milestone_template_requirements" USING btree ("template_id","display_sequence","id");--> statement-breakpoint
CREATE UNIQUE INDEX "research_milestone_templates_one_active_idx" ON "research_milestone_templates" USING btree ("lifecycle_state") WHERE "research_milestone_templates"."lifecycle_state" = 'Active';--> statement-breakpoint
CREATE INDEX "research_milestone_templates_school_lifecycle_idx" ON "research_milestone_templates" USING btree ("school_year","lifecycle_state","id");--> statement-breakpoint
CREATE UNIQUE INDEX "research_milestone_verification_attempts_one_pending_idx" ON "research_milestone_verification_attempts" USING btree ("milestone_id") WHERE "research_milestone_verification_attempts"."state" = 'Pending';--> statement-breakpoint
CREATE INDEX "research_milestone_verification_attempts_milestone_idx" ON "research_milestone_verification_attempts" USING btree ("milestone_id","requested_at","id");--> statement-breakpoint
ALTER TABLE "research_papers" ADD CONSTRAINT "research_papers_milestone_template_id_research_milestone_templates_id_fk" FOREIGN KEY ("milestone_template_id") REFERENCES "public"."research_milestone_templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_template_requirement_id_research_milestone_template_requirements_id_fk" FOREIGN KEY ("template_requirement_id") REFERENCES "public"."research_milestone_template_requirements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_extended_by_users_id_fk" FOREIGN KEY ("extended_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_papers" ADD CONSTRAINT "research_papers_id_template_unique" UNIQUE("id","milestone_template_id");--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_paper_template_fk" FOREIGN KEY ("paper_id","template_id") REFERENCES "public"."research_papers"("id","milestone_template_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_requirement_template_fk" FOREIGN KEY ("template_requirement_id","template_id") REFERENCES "public"."research_milestone_template_requirements"("id","template_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_current_manual_attempt_fk" FOREIGN KEY ("current_manual_attempt_id","id") REFERENCES "public"."research_milestone_verification_attempts"("id","milestone_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_paper_template_requirement_unique" UNIQUE("paper_id","template_requirement_id");--> statement-breakpoint
ALTER TABLE "research_papers" ADD CONSTRAINT "research_papers_template_assignment_check" CHECK (("research_papers"."milestone_template_id" is null
        and "research_papers"."milestone_template_assigned_at" is null and "research_papers"."milestone_template_revision" is null)
        or ("research_papers"."milestone_template_id" is not null and "research_papers"."milestone_template_assigned_at" is not null
        and "research_papers"."milestone_template_revision" is not null and "research_papers"."milestone_template_revision" >= 0));--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_verification_type_check" CHECK ("research_milestones"."verification_type" in ('manual', 'manuscript'));--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_template_snapshot_check" CHECK (("research_milestones"."template_id" is null and "research_milestones"."template_requirement_id" is null
        and ("research_milestones"."display_sequence" is null or ("research_milestones"."display_sequence" >= 0 and "research_milestones"."display_sequence" <= 999))
        and (("research_milestones"."baseline_due_date" is null and "research_milestones"."effective_due_date" is null)
            or ("research_milestones"."baseline_due_date" is not null and "research_milestones"."effective_due_date" is not null)))
        or ("research_milestones"."template_id" is not null and "research_milestones"."template_requirement_id" is not null and "research_milestones"."display_sequence" is not null
        and "research_milestones"."baseline_due_date" is not null and "research_milestones"."effective_due_date" is not null
        and "research_milestones"."display_sequence" >= 0 and "research_milestones"."display_sequence" <= 999));--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_extension_check" CHECK (("research_milestones"."extension_reason" is null and "research_milestones"."extended_by" is null and "research_milestones"."extended_at" is null)
        or ("research_milestones"."extension_reason" is not null and char_length("research_milestones"."extension_reason") between 1 and 2000 and "research_milestones"."extended_by" is not null and "research_milestones"."extended_at" is not null));--> statement-breakpoint
ALTER TABLE "research_milestones" ADD CONSTRAINT "research_milestones_verification_check" CHECK ((
        ("research_milestones"."verified_by" is null and "research_milestones"."verified_at" is null)
        or ("research_milestones"."verified_by" is not null and "research_milestones"."verified_at" is not null)
    ) and (
        ("research_milestones"."verification_type" = 'manuscript' and "research_milestones"."current_manual_attempt_id" is null
            and ("research_milestones"."verified_by" is null or "research_milestones"."submission_id" is not null))
        or ("research_milestones"."verification_type" = 'manual' and "research_milestones"."submission_id" is null and (
            ("research_milestones"."verified_by" is null and "research_milestones"."current_manual_attempt_id" is null)
            or ("research_milestones"."verified_by" is not null and "research_milestones"."current_manual_attempt_id" is not null)
        ))
    ));