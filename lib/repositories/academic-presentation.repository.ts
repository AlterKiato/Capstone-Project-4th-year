import { adviserGroupPredicate } from "./research-adviser.repository";
import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { eligibleGroupStudent } from "@/lib/auth/group-permissions";
import { readAcademicResultRecords } from "./academic-result.repository";
import { readAcademicClearanceEvidence } from "./academic-clearance.repository";
import { readResearchClearances } from "./research-clearance.repository";
import type { AcademicPresentationSource } from "@/lib/academic-presentation";

export function createAcademicPresentationRepository(database: PostgresJsDatabase<typeof schema>) {
    return { async read(userId: number, roleId: number, paperId: number): Promise<AcademicPresentationSource | null> {
        return database.transaction(async tx => {
            const { users, researchGroups: groups, researchPapers: papers, groupMembers: members, repositories, submissions } = schema;
            const [actor] = await tx.select({ roleId: users.roleId, isActive: users.isActive, emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt })
                .from(users).where(eq(users.id, userId));
            if (!actor?.isActive || actor.roleId !== roleId || ![1, 2, 3].includes(roleId)) return null;
            const [project] = await tx.select({ id: papers.id, title: papers.title, groupId: groups.id, groupName: groups.groupName,
                schoolYear: groups.schoolYear, strand: groups.strand, section: groups.section, groupStatus: groups.status, archivedAt: papers.archivedAt })
                .from(papers).innerJoin(groups, eq(groups.id, papers.groupId)).where(and(eq(papers.id, paperId), roleId === 2 ? adviserGroupPredicate(userId, sql`research_groups.id`) : undefined));
            if (!project) return null;
            if (roleId === 3) {
                if (!eligibleGroupStudent(actor) || project.groupStatus !== "active") return null;
                const [membership] = await tx.select({ id: members.id }).from(members).where(and(eq(members.groupId, project.groupId), eq(members.userId, userId)));
                if (!membership) return null;
            }
            const names = await tx.select({ first: users.firstName, last: users.lastName }).from(members)
                .innerJoin(users, eq(users.id, members.userId)).where(eq(members.groupId, project.groupId)).orderBy(asc(members.id));
            const [published] = await tx.select({ published: repositories.isPublished, version: submissions.version, publishedAt: repositories.publishedAt })
                .from(repositories).leftJoin(submissions, and(eq(submissions.id, repositories.submissionId), eq(submissions.paperId, paperId)))
                .where(eq(repositories.paperId, paperId));
            const archived = Boolean(project.archivedAt) || project.groupStatus !== "active";
            return { project: { id: paperId, title: project.title, groupName: project.groupName, schoolYear: project.schoolYear,
                strand: project.strand, section: project.section, members: names.map(row => `${row.first} ${row.last}`) },
                current: (await readAcademicResultRecords(tx, paperId))[0] ?? null,
                evidence: await readAcademicClearanceEvidence(tx, paperId, archived), clearances: await readResearchClearances(tx, paperId),
                publication: { published: published?.published ?? false, version: published?.version ?? null, publishedAt: published?.publishedAt?.toISOString() ?? null } };
        }, { isolationLevel: "repeatable read", accessMode: "read only" });
    } };
}
