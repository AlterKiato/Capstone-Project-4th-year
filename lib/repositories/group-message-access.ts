import { sql, type SQL } from "drizzle-orm";
import { groupMembers, mainAdviserDesignation, researchGroups, researchPapers, submissions, users, coAdviserReviewAssignments as assignments } from "@/db/schema";

/** Current B2 reading policy shared by locked requests and recipient lifecycle updates.
 * The caller query contains research_groups. Read-state metadata never grants access. */
export function groupMessageReadingAccess(userId: number | SQL) {
    return sql`${researchGroups.status} = 'active' and ${researchGroups.permissionMode} in ('legacy','leader_managed')
        and exists (select 1 from ${users} reader where reader.id = ${userId} and reader.is_active = true and (
            (reader.role_id = 3 and (not reader.email_verification_required or reader.email_verified_at is not null)
                and exists (select 1 from ${groupMembers} where ${groupMembers.groupId} = ${researchGroups.id} and ${groupMembers.userId} = reader.id))
            or (reader.role_id = 2 and exists (select 1 from ${mainAdviserDesignation} d inner join ${users} main_account on main_account.id = d.main_adviser_id
                where d.id = 1 and main_account.is_active = true and main_account.role_id = 2 and (
                    d.main_adviser_id = reader.id or exists (select 1 from ${assignments}
                        inner join ${submissions} on ${submissions.id} = ${assignments.submissionId}
                        inner join ${researchPapers} on ${researchPapers.id} = ${submissions.paperId}
                        where ${researchPapers.groupId} = ${researchGroups.id} and ${assignments.coAdviserId} = reader.id
                        and ${assignments.state} = 'open' and ${submissions.status} in ('Submitted','Under Review')))))))`;
}
