CREATE TABLE "research_clearances" (
	"id" serial PRIMARY KEY NOT NULL,
	"paper_id" integer NOT NULL,
	"submission_id" integer NOT NULL,
	"academic_result_id" integer NOT NULL,
	"external_confirmed" boolean NOT NULL,
	"physical_confirmed" boolean NOT NULL,
	"remarks" text NOT NULL,
	"cleared_by" integer NOT NULL,
	"cleared_at" timestamp with time zone DEFAULT now() NOT NULL,
	"invalidated_at" timestamp with time zone,
	"invalidation_reason" text,
	CONSTRAINT "clearance_confirmations_check" CHECK ("research_clearances"."external_confirmed" and "research_clearances"."physical_confirmed"),
	CONSTRAINT "clearance_remarks_check" CHECK (char_length(btrim("research_clearances"."remarks")) between 1 and 4000 and "research_clearances"."remarks" ~ '[^[:space:]]'),
	CONSTRAINT "clearance_invalidation_check" CHECK (("research_clearances"."invalidated_at" is null and "research_clearances"."invalidation_reason" is null) or ("research_clearances"."invalidated_at" is not null and "research_clearances"."invalidation_reason" is not null and char_length(btrim("research_clearances"."invalidation_reason")) between 1 and 200))
);
--> statement-breakpoint
ALTER TABLE "repositories" ADD COLUMN "submission_id" integer;--> statement-breakpoint
ALTER TABLE "research_clearances" ADD CONSTRAINT "research_clearances_paper_id_research_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."research_papers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_clearances" ADD CONSTRAINT "research_clearances_academic_result_id_academic_evaluation_results_id_fk" FOREIGN KEY ("academic_result_id") REFERENCES "public"."academic_evaluation_results"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_clearances" ADD CONSTRAINT "research_clearances_cleared_by_users_id_fk" FOREIGN KEY ("cleared_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_clearances" ADD CONSTRAINT "clearance_submission_project_fk" FOREIGN KEY ("submission_id","paper_id") REFERENCES "public"."submissions"("id","paper_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "clearance_one_valid_project_idx" ON "research_clearances" USING btree ("paper_id") WHERE "research_clearances"."invalidated_at" is null;--> statement-breakpoint
ALTER TABLE "repositories" ADD CONSTRAINT "repository_submission_project_fk" FOREIGN KEY ("submission_id","paper_id") REFERENCES "public"."submissions"("id","paper_id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
-- Bind only the document selected by the old public resolver. Never fabricate clearance.
UPDATE public.repositories r SET submission_id = (
    SELECT s.id FROM public.submissions s JOIN public.research_papers p ON p.id = s.paper_id
    WHERE s.paper_id = r.paper_id AND s.status = 'Approved' AND (NOT r.is_published OR p.status = 'Approved')
    ORDER BY s.submitted_at DESC, s.id DESC LIMIT 1
);
--> statement-breakpoint
CREATE FUNCTION public.guard_research_clearance() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.invalidated_at IS NOT NULL OR NOT EXISTS (
            SELECT 1 FROM public.academic_evaluation_results a
            JOIN public.submissions s ON s.id = NEW.submission_id AND s.paper_id = NEW.paper_id
            WHERE a.id = NEW.academic_result_id AND a.paper_id = NEW.paper_id AND s.status = 'Approved'
        ) THEN RAISE EXCEPTION 'Clearance evidence relationship is invalid'; END IF;
        RETURN NEW;
    END IF;
    IF TG_OP <> 'UPDATE' OR OLD.invalidated_at IS NOT NULL OR NEW.invalidated_at IS NULL
        OR (to_jsonb(NEW) - 'invalidated_at' - 'invalidation_reason') IS DISTINCT FROM
           (to_jsonb(OLD) - 'invalidated_at' - 'invalidation_reason') THEN
        RAISE EXCEPTION 'Clearance history is immutable except one-way invalidation';
    END IF;
    RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER clearance_history_guard BEFORE INSERT OR UPDATE OR DELETE ON public.research_clearances
FOR EACH ROW EXECUTE FUNCTION public.guard_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_no_truncate BEFORE TRUNCATE ON public.research_clearances
FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_submission_evaluation_mutation();
--> statement-breakpoint
-- Existing evidence writers need no new code path. Paper locking serializes changes with grant/publication.
CREATE FUNCTION public.invalidate_research_clearance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE pid integer; rowdata jsonb; olddata jsonb; newdata jsonb;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        olddata := to_jsonb(OLD); newdata := to_jsonb(NEW);
        IF (olddata ? 'paper_id' AND newdata->'paper_id' IS DISTINCT FROM olddata->'paper_id')
            OR (TG_TABLE_NAME = 'revision_group_responses' AND newdata->'item_id' IS DISTINCT FROM olddata->'item_id') THEN
            RAISE EXCEPTION 'Academic evidence ownership cannot be reassigned';
        END IF;
        IF TG_TABLE_NAME = 'research_papers' THEN
            IF (newdata->'archived_at',newdata->'group_id',newdata->'milestone_template_id') IS NOT DISTINCT FROM
               (olddata->'archived_at',olddata->'group_id',olddata->'milestone_template_id') THEN RETURN NEW; END IF;
        ELSIF TG_TABLE_NAME = 'submissions' THEN
            IF (newdata->'paper_id',newdata->'version',newdata->'status',newdata->'file_url') IS NOT DISTINCT FROM
               (olddata->'paper_id',olddata->'version',olddata->'status',olddata->'file_url') THEN RETURN NEW; END IF;
        ELSIF TG_TABLE_NAME = 'revision_group_responses' THEN
            IF (newdata->'item_id',newdata->'action_taken',newdata->'revision',newdata->'frozen_by_submission_id') IS NOT DISTINCT FROM
               (olddata->'item_id',olddata->'action_taken',olddata->'revision',olddata->'frozen_by_submission_id') THEN RETURN NEW; END IF;
        ELSIF TG_TABLE_NAME = 'research_milestones' THEN
            IF (newdata->'paper_id',newdata->'verification_type',newdata->'submission_id',newdata->'verified_by',newdata->'verified_at',newdata->'current_manual_attempt_id',newdata->'completion_criteria') IS NOT DISTINCT FROM
               (olddata->'paper_id',olddata->'verification_type',olddata->'submission_id',olddata->'verified_by',olddata->'verified_at',olddata->'current_manual_attempt_id',olddata->'completion_criteria') THEN RETURN NEW; END IF;
        ELSIF TG_TABLE_NAME = 'research_milestone_verification_attempts' THEN
            IF (newdata->'state',newdata->'resolved_by',newdata->'resolved_at',newdata->'verification_notes') IS NOT DISTINCT FROM
               (olddata->'state',olddata->'resolved_by',olddata->'resolved_at',olddata->'verification_notes') THEN RETURN NEW; END IF;
        ELSIF TG_TABLE_NAME = 'research_groups' THEN
            IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
        END IF;
    END IF;
    rowdata := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
    IF TG_TABLE_NAME = 'research_groups' THEN
        FOR pid IN SELECT id FROM public.research_papers WHERE group_id = (rowdata->>'id')::integer ORDER BY id LOOP
            PERFORM 1 FROM public.research_papers WHERE id = pid FOR UPDATE;
            UPDATE public.research_clearances SET invalidated_at = clock_timestamp(), invalidation_reason = 'Research group status changed'
                WHERE paper_id = pid AND invalidated_at IS NULL;
        END LOOP;
        RETURN NULL;
    ELSIF TG_TABLE_NAME = 'research_papers' THEN pid := (rowdata->>'id')::integer;
    ELSIF TG_TABLE_NAME = 'revision_items' THEN
        SELECT s.paper_id INTO pid FROM public.feedbacks f JOIN public.submissions s ON s.id = f.submission_id WHERE f.id = (rowdata->>'feedback_id')::integer;
    ELSIF TG_TABLE_NAME = 'feedbacks' THEN
        SELECT paper_id INTO pid FROM public.submissions WHERE id = (rowdata->>'submission_id')::integer;
    ELSIF TG_TABLE_NAME = 'revision_group_responses' THEN
        SELECT s.paper_id INTO pid FROM public.revision_items i JOIN public.feedbacks f ON f.id = i.feedback_id
            JOIN public.submissions s ON s.id = f.submission_id WHERE i.id = (rowdata->>'item_id')::integer;
    ELSIF TG_TABLE_NAME = 'research_milestone_verification_attempts' THEN
        SELECT paper_id INTO pid FROM public.research_milestones WHERE current_manual_attempt_id = (rowdata->>'id')::integer;
    ELSE pid := (rowdata->>'paper_id')::integer;
    END IF;
    IF pid IS NOT NULL THEN
        PERFORM 1 FROM public.research_papers WHERE id = pid FOR UPDATE;
        UPDATE public.research_clearances SET invalidated_at = clock_timestamp(), invalidation_reason = 'Academic evidence changed: ' || TG_TABLE_NAME
            WHERE paper_id = pid AND invalidated_at IS NULL;
    END IF;
    RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER INSERT OR UPDATE OR DELETE ON public.submissions FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER INSERT ON public.academic_evaluation_results FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER INSERT ON public.revision_items FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER INSERT ON public.feedbacks FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER INSERT OR UPDATE OR DELETE ON public.revision_group_responses FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER INSERT OR UPDATE OR DELETE ON public.research_milestones FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER UPDATE OR DELETE ON public.research_milestone_verification_attempts FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER UPDATE ON public.research_papers FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE TRIGGER clearance_evidence_changed AFTER UPDATE ON public.research_groups FOR EACH ROW EXECUTE FUNCTION public.invalidate_research_clearance();
--> statement-breakpoint
CREATE FUNCTION public.guard_clearance_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.is_published AND NEW.submission_id IS DISTINCT FROM OLD.submission_id THEN
        RAISE EXCEPTION 'Unpublish before changing the published document';
    END IF;
    IF NEW.is_published AND (TG_OP = 'INSERT' OR NOT OLD.is_published) THEN
        PERFORM 1 FROM public.research_papers WHERE id = NEW.paper_id FOR UPDATE;
        IF NOT EXISTS (SELECT 1 FROM public.research_clearances c JOIN public.research_papers p ON p.id = c.paper_id
            JOIN public.research_groups g ON g.id = p.group_id
            JOIN public.submissions s ON s.id = c.submission_id AND s.paper_id = c.paper_id
            WHERE c.paper_id = NEW.paper_id AND c.submission_id = NEW.submission_id AND c.invalidated_at IS NULL
                AND p.archived_at IS NULL AND g.status = 'active' AND s.status = 'Approved') THEN
            RAISE EXCEPTION 'Valid final clearance for the exact published manuscript is required';
        END IF;
    END IF;
    RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER repository_clearance_guard BEFORE INSERT OR UPDATE ON public.repositories FOR EACH ROW EXECUTE FUNCTION public.guard_clearance_publication();
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.guard_research_clearance(), public.invalidate_research_clearance(), public.guard_clearance_publication() FROM PUBLIC;
