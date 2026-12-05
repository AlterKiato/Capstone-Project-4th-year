import { adviserGroupPredicate } from "./research-adviser.repository";
import { currentMainAdviserPredicate } from "./research-supervision.repository";
import "server-only";
import { and, asc, desc, eq, notExists, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { academicSections, groupMembers, researchGroups, researchPapers, users } from "@/db/schema";
import { ROLE_IDS } from "@/lib/auth/roles";

export async function readAdviserGroups(adviserId: number) {
    const supervised = adviserGroupPredicate(adviserId, sql`research_groups.id`);
    // Preserve the existing unpaginated supervised directory without per-row reads.
    const [groups, members, projects] = await Promise.all([
        // Keep the correlated ID qualified: Drizzle unqualifies interpolated columns in single-table selections.
        db.select({ id: researchGroups.id, groupName: researchGroups.groupName,
            researchAdviserName: sql<string | null>`(select trim(u.first_name || ' ' || u.last_name)
                from research_group_adviser_assignments ga join research_adviser_designations ra on ra.id=ga.designation_id
                join users u on u.id=ra.adviser_id where ga.group_id=research_groups.id and ga.ended_at is null
                and ra.revoked_at is null and u.is_active=true and u.role_id=2)`,
            strand: researchGroups.strand, section: researchGroups.section,
            schoolYear: researchGroups.schoolYear, status: researchGroups.status,
            permissionMode: researchGroups.permissionMode, leaderMemberId: researchGroups.leaderMemberId,
        }).from(researchGroups).where(supervised).orderBy(desc(researchGroups.createdAt), desc(researchGroups.id)),
        db.select({ id: groupMembers.id, groupId: groupMembers.groupId, userId: users.id,
            firstName: users.firstName, lastName: users.lastName, email: users.email,
            eligible: sql<boolean>`${users.isActive} and ${users.roleId} = ${ROLE_IDS.STUDENT} and (not ${users.emailVerificationRequired} or ${users.emailVerifiedAt} is not null)`,
        }).from(groupMembers).innerJoin(researchGroups, eq(groupMembers.groupId, researchGroups.id))
            .innerJoin(users, eq(groupMembers.userId, users.id)).where(supervised)
            .orderBy(asc(users.lastName), asc(users.firstName), asc(groupMembers.id)),
        db.select({ id: researchPapers.id, groupId: researchPapers.groupId,
            title: researchPapers.title, status: researchPapers.status, archivedAt: researchPapers.archivedAt,
        }).from(researchPapers).innerJoin(researchGroups, eq(researchPapers.groupId, researchGroups.id))
            .where(supervised).orderBy(desc(researchPapers.createdAt), desc(researchPapers.id)),
    ]);
    return groups.map(group => {
        const directory = members.filter(member => member.groupId === group.id);
        const leader = directory.find(member => member.id === group.leaderMemberId && member.eligible);
        return { ...group, leaderName: leader ? `${leader.firstName} ${leader.lastName}`.trim() : null,
            members: directory.map(member => ({ id: member.id, groupId: member.groupId, userId: member.userId,
                firstName: member.firstName, lastName: member.lastName, email: member.email })),
            projects: projects.filter(project => project.groupId === group.id) };
    });
}

export async function readEligibleGroupStudents(groupId: number, adviserId: number) {
    return db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, email: users.email,
        academicAffiliation: { id: academicSections.id, strand: academicSections.strand,
            section: academicSections.section, schoolYear: academicSections.schoolYear, isActive: academicSections.isActive } })
        .from(users).leftJoin(academicSections, eq(users.academicSectionId, academicSections.id))
        .where(and(currentMainAdviserPredicate(adviserId), eq(users.roleId, ROLE_IDS.STUDENT),
            notExists(db.select({ id: groupMembers.id }).from(groupMembers)
                .innerJoin(researchGroups, eq(groupMembers.groupId, researchGroups.id))
                .where(and(eq(groupMembers.userId, users.id), eq(researchGroups.status, "active")))),
            notExists(db.select({ id: groupMembers.id }).from(groupMembers)
                .where(and(eq(groupMembers.userId, users.id), eq(groupMembers.groupId, groupId))))))
        .orderBy(asc(users.lastName), asc(users.firstName), asc(users.id));
}
