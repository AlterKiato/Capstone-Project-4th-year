-- Quiet regular-local installation only. Exclude older delegation writers through compatible release.
LOCK TABLE users, main_adviser_designation, research_groups, co_adviser_review_assignments, group_message_read_states IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
CREATE TABLE "research_adviser_designations" (
	"id" serial PRIMARY KEY NOT NULL,
	"position" integer NOT NULL,
	"adviser_id" integer NOT NULL,
	"designated_by" integer NOT NULL,
	"designated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_by" integer,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "research_adviser_position_check" CHECK ("research_adviser_designations"."position" in (1, 2)),
	CONSTRAINT "research_adviser_revocation_check" CHECK (("research_adviser_designations"."revoked_at" is null and "research_adviser_designations"."revoked_by" is null) or ("research_adviser_designations"."revoked_at" is not null and "research_adviser_designations"."revoked_at" >= "research_adviser_designations"."designated_at" and "research_adviser_designations"."revoked_by" is not null))
);
--> statement-breakpoint
CREATE TABLE "research_group_adviser_assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"group_id" integer NOT NULL,
	"designation_id" integer NOT NULL,
	"assigned_by" integer NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_by" integer,
	"ended_at" timestamp with time zone,
	CONSTRAINT "research_group_adviser_end_check" CHECK (("research_group_adviser_assignments"."ended_at" is null and "research_group_adviser_assignments"."ended_by" is null) or ("research_group_adviser_assignments"."ended_at" is not null and "research_group_adviser_assignments"."ended_at" >= "research_group_adviser_assignments"."assigned_at" and "research_group_adviser_assignments"."ended_by" is not null))
);
--> statement-breakpoint
ALTER TABLE "research_adviser_designations" ADD CONSTRAINT "research_adviser_designations_adviser_id_users_id_fk" FOREIGN KEY ("adviser_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_adviser_designations" ADD CONSTRAINT "research_adviser_designations_designated_by_users_id_fk" FOREIGN KEY ("designated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_adviser_designations" ADD CONSTRAINT "research_adviser_designations_revoked_by_users_id_fk" FOREIGN KEY ("revoked_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_group_adviser_assignments" ADD CONSTRAINT "research_group_adviser_assignments_group_id_research_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."research_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_group_adviser_assignments" ADD CONSTRAINT "research_group_adviser_assignments_designation_id_research_adviser_designations_id_fk" FOREIGN KEY ("designation_id") REFERENCES "public"."research_adviser_designations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_group_adviser_assignments" ADD CONSTRAINT "research_group_adviser_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_group_adviser_assignments" ADD CONSTRAINT "research_group_adviser_assignments_ended_by_users_id_fk" FOREIGN KEY ("ended_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "research_adviser_active_position_unique" ON "research_adviser_designations" USING btree ("position") WHERE "research_adviser_designations"."revoked_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "research_adviser_active_account_unique" ON "research_adviser_designations" USING btree ("adviser_id") WHERE "research_adviser_designations"."revoked_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "research_group_active_adviser_unique" ON "research_group_adviser_assignments" USING btree ("group_id") WHERE "research_group_adviser_assignments"."ended_at" is null;--> statement-breakpoint
CREATE INDEX "research_group_adviser_designation_idx" ON "research_group_adviser_assignments" USING btree ("designation_id");
--> statement-breakpoint
-- The singleton revision also serializes RA configuration before an MRA is configured.
ALTER TABLE main_adviser_designation DROP CONSTRAINT main_adviser_configuration_check;
ALTER TABLE main_adviser_designation ADD CONSTRAINT main_adviser_configuration_check CHECK (
    (main_adviser_id IS NULL AND updated_by IS NULL AND revision=0) OR (updated_by IS NOT NULL AND revision>0));
--> statement-breakpoint
CREATE FUNCTION research_adviser_designation_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE main_id integer;
BEGIN
    IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Research Adviser history is retained'; END IF;
    SELECT main_adviser_id INTO main_id FROM main_adviser_designation WHERE id=1 FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Supervision configuration unavailable'; END IF;
    IF TG_OP='INSERT' THEN
        IF NEW.revoked_at IS NOT NULL OR NEW.revoked_by IS NOT NULL
            OR NEW.adviser_id=main_id
            OR NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.adviser_id AND is_active AND role_id=2)
            OR NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.designated_by AND is_active AND role_id=1)
        THEN RAISE EXCEPTION 'Ineligible Research Adviser designation'; END IF;
    ELSE
        IF OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL
            OR (to_jsonb(NEW)-'revoked_at'-'revoked_by') IS DISTINCT FROM (to_jsonb(OLD)-'revoked_at'-'revoked_by')
            OR NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.revoked_by AND is_active AND role_id=1)
        THEN RAISE EXCEPTION 'Only one-way designation revocation is permitted'; END IF;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER research_adviser_designation_guard BEFORE INSERT OR UPDATE OR DELETE ON research_adviser_designations
FOR EACH ROW EXECUTE FUNCTION research_adviser_designation_guard();
REVOKE ALL ON FUNCTION research_adviser_designation_guard() FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION main_research_adviser_exclusivity_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM research_adviser_designations WHERE adviser_id=NEW.main_adviser_id AND revoked_at IS NULL)
    THEN RAISE EXCEPTION 'Main and Research Adviser designations are exclusive'; END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER main_research_adviser_exclusivity_guard BEFORE UPDATE ON main_adviser_designation
FOR EACH ROW EXECUTE FUNCTION main_research_adviser_exclusivity_guard();
REVOKE ALL ON FUNCTION main_research_adviser_exclusivity_guard() FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION research_group_adviser_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE main_id integer;
BEGIN
    IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Group assignment history is retained'; END IF;
    SELECT main_adviser_id INTO main_id FROM main_adviser_designation WHERE id=1 FOR SHARE;
    IF TG_OP='INSERT' THEN
        IF NEW.ended_at IS NOT NULL OR NEW.ended_by IS NOT NULL OR NEW.assigned_by IS DISTINCT FROM main_id
            OR NOT EXISTS (SELECT 1 FROM users WHERE id=main_id AND is_active AND role_id=2)
            OR NOT EXISTS (SELECT 1 FROM research_adviser_designations ra JOIN users u ON u.id=ra.adviser_id
                WHERE ra.id=NEW.designation_id AND ra.revoked_at IS NULL AND u.is_active AND u.role_id=2 AND u.id<>main_id)
            OR NOT EXISTS (SELECT 1 FROM research_groups WHERE id=NEW.group_id AND status='active')
        THEN RAISE EXCEPTION 'Ineligible group Research Adviser assignment'; END IF;
    ELSE
        IF OLD.ended_at IS NOT NULL OR NEW.ended_at IS NULL
            OR (to_jsonb(NEW)-'ended_at'-'ended_by') IS DISTINCT FROM (to_jsonb(OLD)-'ended_at'-'ended_by')
            OR NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.ended_by AND is_active AND
                (role_id=1 OR (role_id=2 AND id=main_id)))
        THEN RAISE EXCEPTION 'Only one-way group assignment closure is permitted'; END IF;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER research_group_adviser_guard BEFORE INSERT OR UPDATE OR DELETE ON research_group_adviser_assignments
FOR EACH ROW EXECUTE FUNCTION research_group_adviser_guard();
REVOKE ALL ON FUNCTION research_group_adviser_guard() FROM PUBLIC;
--> statement-breakpoint
-- No invented authenticated actor: preserve assigned_by; operator closure has a reason and timestamp.
UPDATE co_adviser_review_assignments SET state='closed', closed_at=greatest(clock_timestamp(),created_at),
    closed_by=NULL, closure_reason='rae-01-retired' WHERE state='open';
--> statement-breakpoint
CREATE FUNCTION retired_co_adviser_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Co-Adviser delegation is retired; historical records are immutable';
END $$;
CREATE TRIGGER retired_co_adviser_guard BEFORE INSERT OR UPDATE OR DELETE ON co_adviser_review_assignments
FOR EACH ROW EXECUTE FUNCTION retired_co_adviser_guard();
REVOKE ALL ON FUNCTION retired_co_adviser_guard() FROM PUBLIC;
--> statement-breakpoint
-- Reader cursors are disposable metadata. Keep every continuing MRA/Student cursor exactly as stored.
DELETE FROM group_message_read_states rs WHERE NOT EXISTS (
    SELECT 1 FROM research_groups g JOIN users u ON u.id=rs.user_id
    WHERE g.id=rs.group_id AND g.status='active' AND g.permission_mode IN ('legacy','leader_managed') AND u.is_active AND (
        (u.role_id=3 AND (NOT u.email_verification_required OR u.email_verified_at IS NOT NULL)
            AND EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id=g.id AND gm.user_id=u.id))
        OR (u.role_id=2 AND EXISTS (SELECT 1 FROM main_adviser_designation m WHERE m.id=1 AND m.main_adviser_id=u.id))));
