import { z } from "zod";

const id = z.number().int().positive().max(2147483647);
const content = { title: z.string().trim().min(1).max(200), message: z.string().trim().min(1).max(10000) };
const year = z.string().regex(/^[1-9]\d{3}-[1-9]\d{3}$/).refine(value => Number(value.slice(5)) === Number(value.slice(0, 4)) + 1);
const choices = <T extends z.ZodType>(item: T) => z.array(item).min(1).max(200).refine(values => new Set(values).size === values.length);
export const announcementAudienceSchema = z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("groups"), groupIds: choices(id) }).strict(),
    z.object({ mode: z.literal("everyone") }).strict(),
    z.object({ mode: z.literal("roles"), roleIds: choices(z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])) }).strict(),
    z.object({ mode: z.literal("strands"), schoolYear: year, strands: choices(z.string().trim().min(1).max(50)) }).strict(),
    z.object({ mode: z.literal("sections"), schoolYear: year, sectionIds: choices(id) }).strict(),
]);
export const publishAnnouncementSchema = z.object({ ...content, requestId: z.uuid(), audience: announcementAudienceSchema }).strict();
export const editAnnouncementSchema = z.object({ ...content, id, revision: z.number().int().min(0).max(2147483646) }).strict();
export const archiveAnnouncementSchema = z.object({ id, revision: z.number().int().min(0).max(2147483646) }).strict();
export const announcementQuerySchema = z.object({ id: id.optional(), archived: z.boolean().default(false), search: z.string().trim().max(100).default(""), page: z.number().int().min(1).max(100000).default(1) }).strict();
export type AnnouncementAudience = z.infer<typeof announcementAudienceSchema>;
export type PublishAnnouncementInput = z.infer<typeof publishAnnouncementSchema>;
