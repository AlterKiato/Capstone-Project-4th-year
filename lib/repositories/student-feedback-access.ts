import "server-only";
import { sql } from "drizzle-orm";
import { groupMembers, researchGroups, users } from "@/db/schema";

/** Academic narrative reads only. Does not grant PDF, evaluation or mutation authority. */
export function studentFeedbackGroupIds(studentId: number) {
    return sql`(select ${groupMembers.groupId} from ${groupMembers}
        inner join ${researchGroups} on ${researchGroups.id} = ${groupMembers.groupId}
        inner join ${users} on ${users.id} = ${groupMembers.userId}
        where ${groupMembers.userId} = ${studentId} and ${researchGroups.status} = 'active'
        and ${users.isActive} = true and ${users.roleId} = 3)`;
}
