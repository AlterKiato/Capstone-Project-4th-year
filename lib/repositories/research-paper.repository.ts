import { desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import { researchPapers } from "@/db/schema";

/**
 * Retrieves all research papers belonging
 * to a specific research group.
 */
export async function findResearchPapersByGroupId(
    groupId: number
) {
    return await db
        .select()
        .from(researchPapers)
        .where(
            eq(
                researchPapers.groupId,
                groupId
            )
        )
        .orderBy(
            desc(
                researchPapers.createdAt
            )
        );
}

/**
 * Retrieves a research paper by its ID.
 */
export async function findResearchPaperById(
    id: number
) {
    const [paper] = await db
        .select()
        .from(researchPapers)
        .where(
            eq(
                researchPapers.id,
                id
            )
        );

    return paper;
}

/**
 * Creates a new research paper.
 */
export async function createResearchPaper(
    data: typeof researchPapers.$inferInsert
) {
    const [paper] = await db
        .insert(researchPapers)
        .values(data)
        .returning();

    return paper;
}
