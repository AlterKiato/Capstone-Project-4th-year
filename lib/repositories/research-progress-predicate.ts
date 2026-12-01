import "server-only";
import { sql } from "drizzle-orm";
import { researchMilestones as m, submissions as s, researchMilestoneVerificationAttempts as a } from "@/db/schema";
/** SQL equivalent of milestoneCompleted; used by every institutional/report aggregate. */
export function milestoneCompletionSql() {
    return sql<boolean>`(${m.verifiedBy} is not null and ${m.verifiedAt} is not null and (
        (${m.verificationType} = 'manuscript' and ${m.currentManualAttemptId} is null and exists
            (select 1 from ${s} where ${s.id} = ${m.submissionId} and ${s.paperId} = ${m.paperId} and ${s.status} = 'Approved'))
        or (${m.verificationType} = 'manual' and ${m.submissionId} is null and exists
            (select 1 from ${a} where ${a.id} = ${m.currentManualAttemptId} and ${a.milestoneId} = ${m.id}
             and ${a.state} = 'Resolved' and ${a.resolvedBy} = ${m.verifiedBy} and ${a.resolvedAt} = ${m.verifiedAt}
             and ${a.verificationNotes} ~ '[^[:space:]]'))))`;
}
export function milestoneAwaitingSql() {
    return sql<boolean>`(not ${milestoneCompletionSql()} and (
        (${m.verificationType} = 'manual' and exists (select 1 from ${a} where ${a.milestoneId} = ${m.id} and ${a.state} = 'Pending'))
        or (${m.verificationType} = 'manuscript' and exists (select 1 from ${s} where ${s.id} = ${m.submissionId}
            and ${s.paperId} = ${m.paperId} and ${s.status} = 'Approved'))))`;
}
