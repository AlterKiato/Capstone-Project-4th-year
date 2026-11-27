ALTER TABLE "users" ADD COLUMN "institution_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "institution_confirmed_by" integer;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_institution_confirmed_by_users_id_fk" FOREIGN KEY ("institution_confirmed_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;