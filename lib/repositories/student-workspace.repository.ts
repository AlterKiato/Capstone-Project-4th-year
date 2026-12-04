import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { feedbacks, groupMembers, researchGroups, researchPapers, submissions, users,
    submissionEvaluations, submissionEvaluationAssignments } from "@/db/schema";
import { studentFeedbackGroupIds } from "./student-feedback-access";

/** Read-only batches. The service supplies the authenticated Student, never a client actor ID. */
export function createStudentWorkspaceRepository(database: Pick<typeof db, "select">) {
    const activeGroups = (studentId: number) => database.select({ id: groupMembers.groupId })
        .from(groupMembers).innerJoin(researchGroups, eq(groupMembers.groupId, researchGroups.id))
        .where(and(eq(groupMembers.userId, studentId), eq(researchGroups.status, "active")));
    return {
        groups(studentId: number) {
            return database.select({ id: researchGroups.id, groupName: researchGroups.groupName,
                strand: researchGroups.strand, section: researchGroups.section, schoolYear: researchGroups.schoolYear,
                leaderMemberId: researchGroups.leaderMemberId,
            }).from(researchGroups).where(inArray(researchGroups.id, activeGroups(studentId)));
        },
        async members(studentId: number, groupIds: number[]) {
            if (!groupIds.length) return [];
            return database.select({ id: groupMembers.id, groupId: groupMembers.groupId, userId: groupMembers.userId,
                firstName: users.firstName, lastName: users.lastName,
            }).from(groupMembers).leftJoin(users, eq(groupMembers.userId, users.id))
                .where(and(inArray(groupMembers.groupId, groupIds), inArray(groupMembers.groupId, activeGroups(studentId))));
        },
        async projects(studentId: number, groupIds: number[]) {
            if (!groupIds.length) return [];
            return database.select({ id: researchPapers.id, groupId: researchPapers.groupId,
                title: researchPapers.title, abstract: researchPapers.abstract, category: researchPapers.category,
                keywords: researchPapers.keywords, status: researchPapers.status, archivedAt: researchPapers.archivedAt,
                createdAt: researchPapers.createdAt, updatedAt: researchPapers.updatedAt,
            }).from(researchPapers)
                .where(and(inArray(researchPapers.groupId, groupIds), inArray(researchPapers.groupId, activeGroups(studentId))))
                .orderBy(desc(researchPapers.createdAt), desc(researchPapers.id));
        },
        async submissions(studentId: number, paperIds: number[]) {
            if (!paperIds.length) return [];
            return database.select({ id: submissions.id, paperId: submissions.paperId, submittedBy: submissions.submittedBy,
                version: submissions.version, status: submissions.status, remarks: submissions.remarks, submittedAt: submissions.submittedAt,
            }).from(submissions).innerJoin(researchPapers, eq(submissions.paperId, researchPapers.id))
                .where(and(inArray(submissions.paperId, paperIds), inArray(researchPapers.groupId, activeGroups(studentId))))
                .orderBy(desc(submissions.submittedAt), desc(submissions.id));
        },
        async feedback(studentId: number, submissionIds: number[]) {
            if (!submissionIds.length) return [];
            // A row without feedback still confirms that the authorized submission exists.
            // Missing/reassigned submissions can retain the unavailable-feedback state.
            return database.select({ submissionId: submissions.id, id: feedbacks.id, teacherId: feedbacks.teacherId, comments: feedbacks.comments,
                decision: feedbacks.decision, createdAt: feedbacks.createdAt,
                evaluationState: sql<"available" | "none" | null>`case when ${submissions.submittedBy} = ${studentId} and ${submissions.status} in ('Approved', 'Revision Required')
                    and ${feedbacks.decision} = ${submissions.status} then case when exists (
                        select 1 from ${submissionEvaluations} inner join ${submissionEvaluationAssignments}
                        on ${submissionEvaluationAssignments.id} = ${submissionEvaluations.assignmentId}
                        where ${submissionEvaluations.feedbackId} = ${feedbacks.id}
                        and ${submissionEvaluationAssignments.submissionId} = ${submissions.id}
                    ) then 'available' else 'none' end else null end`,
            }).from(submissions).innerJoin(researchPapers, eq(submissions.paperId, researchPapers.id))
                .leftJoin(feedbacks, eq(feedbacks.submissionId, submissions.id))
                .where(and(inArray(submissions.id, submissionIds),
                    inArray(researchPapers.groupId, studentFeedbackGroupIds(studentId))))
                .orderBy(desc(feedbacks.createdAt), desc(feedbacks.id));
        },
    };
}

export const studentWorkspaceRepository = createStudentWorkspaceRepository(db);
