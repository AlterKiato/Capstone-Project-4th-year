import "server-only";
import { getSession } from "@/lib/auth/session";
import { isStudentVerificationPending } from "@/lib/auth/student-verification";
import { announcementTransaction } from "@/lib/repositories/announcement.repository";
import { announcementQuerySchema, publishAnnouncementSchema, editAnnouncementSchema, archiveAnnouncementSchema } from "@/lib/validations/announcement";
import { ROLE_NAMES } from "@/lib/auth/roles";

export const canPublishAnnouncement = (actor: { roleId: number; isMain: boolean; isResearch?: boolean }) => actor.roleId === 1 || (actor.roleId === 2 && (actor.isMain || !!actor.isResearch));
export const canManageAnnouncement = (actor: { id: number; roleId: number; isMain: boolean; isResearch?: boolean }, authorId: number) => actor.roleId === 1 || (canPublishAnnouncement(actor) && actor.id === authorId);
const denied = { success: false, message: "Announcements are unavailable for this account." } as const;

export async function readAnnouncements(input: unknown = {}, latest = false) {
    const parsed = announcementQuerySchema.safeParse(input);
    if (!parsed.success) return denied;
    try {
        const session = await getSession();
        if (!session) return denied;
        return await announcementTransaction(session.userId, async store => {
            const actor = await store.actor();
            if (!actor?.isActive || actor.roleId !== session.roleId || !ROLE_NAMES[actor.roleId] || isStudentVerificationPending(actor)) return denied;
            const restricted = actor.roleId === 2 && !actor.isMain;
            const publisher = canPublishAnnouncement(actor);
            if (parsed.data.archived && !publisher) return denied;
            const rows = await store.list({ ...parsed.data, manager: publisher, admin: actor.roleId === 1, research: restricted, latest });
            const records = await Promise.all(rows.slice(0, latest ? 1 : 20).map(async ({ record, firstName, lastName }) => {
                const targets = latest ? [] : await store.targets(record.id);
                const labels = targets.map(target => target.groupId ? `Group: ${target.groupName}` : target.roleId ? ROLE_NAMES[target.roleId] : target.strand ?? `${target.sectionStrand} ${target.section}`);
                const scoped = !restricted || record.audienceMode === "groups" && targets.length > 0 &&
                    targets.every(t => t.groupId !== null) && await store.authorizeGroups(targets.map(t => t.groupId!), true);
                return { id: record.id, title: record.title, message: record.message, revision: record.revision,
                    author: `${firstName} ${lastName}`, publishedAt: record.publishedAt.toISOString(),
                    archived: record.archivedAt !== null, canManage: !record.archivedAt && scoped && canManageAnnouncement(actor, record.authorId),
                    audience: record.audienceMode === "everyone" ? "Everyone" : `${record.schoolYear ? `${record.schoolYear}: ` : ""}${labels.join(", ")}` };
            }));
            return { success: true, data: { records, hasMore: rows.length > 20, canPublish: publisher,
                groupOnly: restricted, groups: publisher && !latest ? await store.groups(restricted) : [],
                catalog: publisher && !restricted && !latest ? await store.catalog() : [] } } as const;
        });
    } catch { return { success: false, message: "Announcements could not be loaded. Reload to try again." } as const; }
}

export async function mutateAnnouncement(kind: "publish" | "edit" | "archive", input: unknown) {
    const schema = kind === "publish" ? publishAnnouncementSchema : kind === "edit" ? editAnnouncementSchema : archiveAnnouncementSchema;
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { success: false, message: "Check the title, message and selected audience. Published audiences cannot be changed." };
    try {
        const session = await getSession();
        if (!session) return denied;
        return await announcementTransaction(session.userId, async store => {
            const actor = await store.actor();
            if (!actor?.isActive || actor.roleId !== session.roleId || isStudentVerificationPending(actor) || !canPublishAnnouncement(actor)) return denied;
            if (kind === "publish") {
                const data = publishAnnouncementSchema.parse(parsed.data);
                const audience = data.audience;
                const restricted = actor.roleId === 2 && !actor.isMain;
                if (restricted && audience.mode !== "groups") return denied;
                if (audience.mode === "groups" && !await store.authorizeGroups(audience.groupIds, restricted)) return denied;
                if (audience.mode === "strands" || audience.mode === "sections") {
                    const catalog = await store.catalog();
                    const cohort = catalog.filter(section => section.schoolYear === audience.schoolYear);
                    const valid = audience.mode === "sections" ? audience.sectionIds.every(id => cohort.some(section => section.id === id))
                        : audience.strands.every(strand => cohort.some(section => section.strand === strand));
                    if (!valid) return { success: false, message: "Choose current catalog values within one school year." };
                }
                const record = await store.publish(data);
                if (!record) return { success: true, message: "This publication request was already processed. Refresh to verify." };
                await store.addTargets(record.id, audience);
                await store.notify(record.id);
                await store.audit(record.id, "Published");
            } else {
                const data = kind === "edit" ? editAnnouncementSchema.parse(parsed.data) : archiveAnnouncementSchema.parse(parsed.data);
                const snapshot = await store.find(data.id);
                if (!snapshot || !canManageAnnouncement(actor, snapshot.authorId)) return denied;
                if (actor.roleId === 2 && !actor.isMain) {
                    const targets = await store.targets(data.id);
                    if (snapshot.audienceMode !== "groups" || targets.some(t => t.groupId === null) ||
                        !await store.authorizeGroups(targets.map(t => t.groupId!), true)) return denied;
                }
                const record = await store.find(data.id, true);
                if (!record || !canManageAnnouncement(actor, record.authorId)) return denied;
                if (record.archivedAt || record.revision !== data.revision) return { success: false, message: "This announcement changed or was archived. Reload before continuing." };
                const content = kind === "edit" ? editAnnouncementSchema.parse(parsed.data) : null;
                await store.update(data.id, data.revision, content ? { title: content.title, message: content.message } : null);
                await store.audit(data.id, kind === "edit" ? "Edited" : "Archived");
            }
            return { success: true, message: kind === "publish" ? "Announcement published." : kind === "edit" ? "Announcement updated." : "Announcement archived." };
        });
    } catch { return { success: false, message: "The change could not be confirmed. Refresh and verify before retrying." }; }
}
export type AnnouncementRecord = NonNullable<Extract<Awaited<ReturnType<typeof readAnnouncements>>, { success: true }>["data"]>["records"][number];
