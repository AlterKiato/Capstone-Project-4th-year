CREATE TABLE "academic_sections" (
	"id" serial PRIMARY KEY NOT NULL,
	"strand" varchar(50) NOT NULL,
	"section" varchar(50) NOT NULL,
	"school_year" varchar(20) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "academic_sections_strand_check" CHECK (length("academic_sections"."strand") > 0 and "academic_sections"."strand" = btrim(regexp_replace("academic_sections"."strand", U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000]+', ' ', 'g'))),
	CONSTRAINT "academic_sections_section_check" CHECK (length("academic_sections"."section") > 0 and "academic_sections"."section" = btrim(regexp_replace("academic_sections"."section", U&'[\0009-\000D\0020\0085\00A0\1680\2000-\200A\2028\2029\202F\205F\3000]+', ' ', 'g'))),
	CONSTRAINT "academic_sections_year_check" CHECK (case when "academic_sections"."school_year" ~ '^[1-9][0-9]{3}-[1-9][0-9]{3}$'
        then right("academic_sections"."school_year", 4)::integer = left("academic_sections"."school_year", 4)::integer + 1 else false end)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "academic_section_id" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "academic_sections_cohort_unique" ON "academic_sections" USING btree ("school_year",lower("strand"),lower("section"));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_academic_section_id_academic_sections_id_fk" FOREIGN KEY ("academic_section_id") REFERENCES "public"."academic_sections"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "users_academic_section_idx" ON "users" USING btree ("academic_section_id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_academic_section_student_check" CHECK ("users"."academic_section_id" is null or "users"."role_id" = 3);