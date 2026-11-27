CREATE TABLE "google_auth_attempts" (
	"state_digest" varchar(64) PRIMARY KEY NOT NULL,
	"browser_digest" varchar(64) NOT NULL,
	"purpose" varchar(8) NOT NULL,
	"user_id" integer,
	"role_id" integer,
	"account_updated_at" timestamp,
	"session_digest" varchar(64),
	"protected_context" varchar(2048) NOT NULL,
	"password_confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	CONSTRAINT "google_auth_attempt_digest_check" CHECK ("google_auth_attempts"."state_digest" ~ '^[a-f0-9]{64}$' and "google_auth_attempts"."browser_digest" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "google_auth_attempt_scope_check" CHECK ((
        ("google_auth_attempts"."purpose" = 'login' and "google_auth_attempts"."user_id" is null and "google_auth_attempts"."role_id" is null and "google_auth_attempts"."account_updated_at" is null and "google_auth_attempts"."session_digest" is null and "google_auth_attempts"."password_confirmed_at" is null)
        or ("google_auth_attempts"."purpose" = 'link' and "google_auth_attempts"."user_id" is not null and "google_auth_attempts"."role_id" in (1,2,3)
            and "google_auth_attempts"."account_updated_at" is not null and "google_auth_attempts"."session_digest" ~ '^[a-f0-9]{64}$' and "google_auth_attempts"."password_confirmed_at" is not null)
    ) is true),
	CONSTRAINT "google_auth_attempt_time_check" CHECK ("google_auth_attempts"."expires_at" = "google_auth_attempts"."created_at" + interval '5 minutes'
        and ("google_auth_attempts"."password_confirmed_at" is null or ("google_auth_attempts"."password_confirmed_at" <= "google_auth_attempts"."created_at"
            and "google_auth_attempts"."password_confirmed_at" > "google_auth_attempts"."created_at" - interval '5 minutes'))
        and ("google_auth_attempts"."consumed_at" is null or ("google_auth_attempts"."consumed_at" >= "google_auth_attempts"."created_at" and "google_auth_attempts"."consumed_at" < "google_auth_attempts"."expires_at")))
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_subject" varchar(255);--> statement-breakpoint
ALTER TABLE "google_auth_attempts" ADD CONSTRAINT "google_auth_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "google_auth_attempt_expiry_idx" ON "google_auth_attempts" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "google_auth_attempt_user_idx" ON "google_auth_attempts" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_google_subject_unique" UNIQUE("google_subject");