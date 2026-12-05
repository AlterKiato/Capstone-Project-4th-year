import "server-only";
import { and, asc, desc, eq, ilike, isNull, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alias } from "drizzle-orm/pg-core";
import { announcements, announcementTargets, academicSections, users, mainAdviserDesignation, notifications, activityLogs, researchGroups, researchAdviserDesignations } from "@/db/schema";
import { assignedResearchAdviserPredicate, currentResearchAdviserPredicate } from "./research-adviser.repository";
import type { PublishAnnouncementInput, AnnouncementAudience } from "@/lib/validations/announcement";

// Shared by feed, direct access and notification delivery; group membership is actual membership.
export function announcementEligibility() {
    return sql`(${announcements.audienceMode} = 'everyone' or exists (
        select 1 from ${announcementTargets} t where t.announcement_id = ${announcements.id} and (
            (${announcements.audienceMode} = 'groups' and ${users.roleId} = 3 and exists (
                select 1 from group_members gm join research_groups rg on rg.id=gm.group_id
                where gm.user_id=${users.id} and gm.group_id=t.group_id and rg.status='active')) or
            (${announcements.audienceMode} = 'roles' and t.role_id = ${users.roleId}) or
            (${users.roleId} = 3 and exists (select 1 from ${academicSections} s
                where s.id = ${users.academicSectionId} and s.school_year = ${announcements.schoolYear}
                and ((${announcements.audienceMode} = 'sections' and t.section_id = s.id)
                    or (${announcements.audienceMode} = 'strands' and lower(t.strand) = lower(s.strand))))))))`;
}

export function researchAnnouncementManagement(actorId: number) {
    return sql`(${announcements.audienceMode} = 'groups' and exists (
        select 1 from ${announcementTargets} t where t.announcement_id=${announcements.id}) and not exists (
        select 1 from ${announcementTargets} t where t.announcement_id=${announcements.id}
        and (t.group_id is null or not (${assignedResearchAdviserPredicate(actorId, sql`t.group_id`)}))))`;
}

export function announcementTransaction<T>(actorId: number, work: (store: ReturnType<typeof storeFor>) => Promise<T>) {
    return db.transaction(tx => work(storeFor(tx, actorId)));
}
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
function storeFor(tx: Transaction, actorId: number) {
    const author = alias(users, "announcement_author");
    return {
        async actor() {
            // Account -> designation -> resource; compatible with designation replacement.
            const [actor] = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive,
                emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt })
                .from(users).where(eq(users.id, actorId)).for("share");
            const [designation] = await tx.select({ mainAdviserId: mainAdviserDesignation.mainAdviserId })
                .from(mainAdviserDesignation).where(eq(mainAdviserDesignation.id, 1)).for("share");
            const [research] = actor?.roleId === 2 && designation?.mainAdviserId !== actorId
                ? await tx.select({ id: researchAdviserDesignations.id }).from(researchAdviserDesignations)
                    .where(and(eq(researchAdviserDesignations.adviserId, actorId), isNull(researchAdviserDesignations.revokedAt), currentResearchAdviserPredicate(actorId))).for("share") : [];
            return actor ? { ...actor, isMain: designation?.mainAdviserId === actorId, isResearch: !!research } : null;
        },
        catalog: () => tx.select({ id: academicSections.id, schoolYear: academicSections.schoolYear,
            strand: academicSections.strand, section: academicSections.section }).from(academicSections)
            .where(eq(academicSections.isActive, true)).orderBy(asc(academicSections.schoolYear), asc(academicSections.strand), asc(academicSections.section)).for("share"),
        groups: (restricted: boolean) => tx.select({ id: researchGroups.id, name: researchGroups.groupName }).from(researchGroups)
            .where(and(eq(researchGroups.status, "active"), restricted ? assignedResearchAdviserPredicate(actorId, sql`${researchGroups.id}`) : undefined))
            .orderBy(asc(researchGroups.groupName), asc(researchGroups.id)),
        async authorizeGroups(ids: number[], restricted: boolean) {
            // Identity/designation already held SHARE; group locks serialize membership/assignment changes.
            for (const id of [...ids].sort((a, b) => a - b)) {
                const [group] = await tx.select({ id: researchGroups.id }).from(researchGroups)
                    .where(and(eq(researchGroups.id, id), eq(researchGroups.status, "active"))).for("share");
                if (!group || restricted && !await tx.execute(sql`select 1 where ${assignedResearchAdviserPredicate(actorId, id)}`).then(rows => rows.length > 0)) return false;
            }
            return ids.length > 0;
        },
        async find(id: number, lock = false) {
            const query = tx.select().from(announcements).where(eq(announcements.id, id));
            const [record] = await (lock ? query.for("update") : query);
            return record;
        },
        async list(options: { manager: boolean; admin: boolean; research: boolean; archived: boolean; search: string; page: number; id?: number; latest?: boolean }) {
            const management = options.admin ? sql`true` : options.manager ? and(eq(announcements.authorId, actorId), options.research ? researchAnnouncementManagement(actorId) : undefined) : sql`false`;
            const visibility = options.latest ? and(isNull(announcements.archivedAt), announcementEligibility()) : options.archived
                ? and(isNotNull(announcements.archivedAt), management)
                : and(isNull(announcements.archivedAt), or(management, announcementEligibility()));
            return tx.select({ record: announcements, firstName: author.firstName, lastName: author.lastName })
                .from(announcements)
                .innerJoin(users, eq(users.id, actorId))
                .innerJoin(author, eq(author.id, announcements.authorId))
                .where(and(visibility, options.id ? eq(announcements.id, options.id) : undefined,
                    options.search ? or(ilike(announcements.title, `%${options.search.replace(/[\\%_]/g, "\\$&")}%`), ilike(announcements.message, `%${options.search.replace(/[\\%_]/g, "\\$&")}%`)) : undefined))
                .orderBy(desc(announcements.publishedAt), desc(announcements.id)).limit(options.latest ? 1 : 21).offset(options.latest ? 0 : (options.page - 1) * 20);
        },
        targets: (id: number) => tx.select({ roleId: announcementTargets.roleId, sectionId: announcementTargets.sectionId, strand: announcementTargets.strand, groupId: announcementTargets.groupId, groupName: researchGroups.groupName,
            section: academicSections.section, sectionStrand: academicSections.strand }).from(announcementTargets)
            .leftJoin(researchGroups, eq(researchGroups.id, announcementTargets.groupId))
            .leftJoin(academicSections, eq(academicSections.id, announcementTargets.sectionId)).where(eq(announcementTargets.announcementId, id)),
        async publish(input: PublishAnnouncementInput) {
            const [record] = await tx.insert(announcements).values({ authorId: actorId, requestId: input.requestId,
                title: input.title, message: input.message, audienceMode: input.audience.mode,
                schoolYear: "schoolYear" in input.audience ? input.audience.schoolYear : null })
                .onConflictDoNothing({ target: [announcements.authorId, announcements.requestId] }).returning();
            return record;
        },
        async addTargets(id: number, audience: AnnouncementAudience) {
            const values = audience.mode === "groups" ? audience.groupIds.map(groupId => ({ announcementId: id, groupId }))
                : audience.mode === "roles" ? audience.roleIds.map(roleId => ({ announcementId: id, roleId }))
                : audience.mode === "sections" ? audience.sectionIds.map(sectionId => ({ announcementId: id, sectionId }))
                : audience.mode === "strands" ? audience.strands.map(strand => ({ announcementId: id, strand })) : [];
            if (values.length) await tx.insert(announcementTargets).values(values);
        },
        async notify(id: number) {
            // One INSERT SELECT uses the same eligibility predicate and current active recipient snapshot.
            await tx.execute(sql`insert into ${notifications} (announcement_id, user_id, title, message)
                select ${id}, ${users.id}, 'New announcement', 'An announcement is available. Open it to check current access.'
                from ${users} inner join ${announcements} on ${announcements.id} = ${id}
                where ${users.isActive} = true and ${users.id} <> ${actorId}
                and (${users.roleId} <> 3 or not ${users.emailVerificationRequired} or ${users.emailVerifiedAt} is not null)
                and ${users.roleId} in (1,2,3,4) and ${announcementEligibility()}
                on conflict (announcement_id, user_id) do nothing`);
        },
        async update(id: number, revision: number, content: { title: string; message: string } | null) {
            await tx.update(announcements).set({ ...(content ?? { archivedAt: new Date() }), updatedAt: new Date(), revision: revision + 1 })
                .where(and(eq(announcements.id, id), eq(announcements.revision, revision), isNull(announcements.archivedAt)));
        },
        audit: (id: number, action: string) => tx.insert(activityLogs).values({ userId: actorId,
            action: `Announcement ${action}`, description: `Announcement ${id}; ${action.toLowerCase()}.` }),
    };
}
