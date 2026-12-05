CREATE TABLE "academic_evaluation_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"paper_id" integer NOT NULL,
	"submission_id" integer NOT NULL,
	"version" integer NOT NULL,
	"kind" varchar(24) NOT NULL,
	"evaluation_date" date NOT NULL,
	"score" numeric(5, 2),
	"recommendation" varchar(40) NOT NULL,
	"remarks" text NOT NULL,
	"requires_redefense" boolean NOT NULL,
	"recorded_by" integer NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "academic_result_project_version_unique" UNIQUE("paper_id","version"),
	CONSTRAINT "academic_result_version_kind_check" CHECK ("academic_evaluation_results"."version" > 0 and (("academic_evaluation_results"."version" = 1 and "academic_evaluation_results"."kind" = 'initial') or ("academic_evaluation_results"."version" > 1 and "academic_evaluation_results"."kind" in ('score_completion','reassessment','subsequent_defense')))),
	CONSTRAINT "academic_result_score_check" CHECK ("academic_evaluation_results"."score" is null or "academic_evaluation_results"."score" between 0 and 100),
	CONSTRAINT "academic_result_completion_check" CHECK ("academic_evaluation_results"."kind" <> 'score_completion' or "academic_evaluation_results"."score" is not null),
	CONSTRAINT "academic_result_recommendation_check" CHECK ("academic_evaluation_results"."recommendation" in ('Approved','Approved with Minor Revisions','Approved with Major Revisions','For Re-defense')),
	CONSTRAINT "academic_result_remarks_check" CHECK (char_length(btrim("academic_evaluation_results"."remarks")) between 1 and 4000 and "academic_evaluation_results"."remarks" ~ '[^[:space:]]'),
	CONSTRAINT "academic_result_redefense_check" CHECK ("academic_evaluation_results"."recommendation" <> 'For Re-defense' or "academic_evaluation_results"."requires_redefense" = true)
);
--> statement-breakpoint
ALTER TABLE "academic_evaluation_results" ADD CONSTRAINT "academic_evaluation_results_paper_id_research_papers_id_fk" FOREIGN KEY ("paper_id") REFERENCES "public"."research_papers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_evaluation_results" ADD CONSTRAINT "academic_evaluation_results_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_evaluation_results" ADD CONSTRAINT "academic_result_submission_project_fk" FOREIGN KEY ("submission_id","paper_id") REFERENCES "public"."submissions"("id","paper_id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
-- Reuse the established immutable-history trigger; internal rubric behavior is unchanged.
CREATE TRIGGER academic_results_immutable BEFORE UPDATE OR DELETE ON public.academic_evaluation_results FOR EACH ROW EXECUTE FUNCTION public.prevent_submission_evaluation_mutation();
--> statement-breakpoint
CREATE TRIGGER academic_results_no_truncate BEFORE TRUNCATE ON public.academic_evaluation_results FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_submission_evaluation_mutation();
