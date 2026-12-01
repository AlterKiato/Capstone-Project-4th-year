import "server-only";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { db } from "@/lib/db";
import { createResearchTrackerRepository } from "@/lib/repositories/research-tracker.repository";
import { trackerQuerySchema } from "@/lib/validations/research-progress";
export function createResearchTrackerService(repository: ReturnType<typeof createResearchTrackerRepository>, account = getCurrentAccount) {
    return { async read(input: unknown) {
        try {
            const actor = await account(), parsed = trackerQuerySchema.safeParse(input);
            if (!actor || !parsed.success || ![2, 3].includes(actor.roleId)
                || (actor.roleId === 3 && (parsed.data.archived || parsed.data.view === "queue"))) return { success: false as const, message: "Research Tracker is unavailable." };
            const data = await repository.read(actor.userId, actor.roleId, parsed.data);
            return data ? { success: true as const, data } : { success: false as const, message: "Research Tracker is unavailable." };
        } catch { return { success: false as const, message: "Research Tracker could not be loaded. Reload to try again." }; }
    } };
}
export const readResearchTracker = createResearchTrackerService(createResearchTrackerRepository(db)).read;
export type TrackerDirectory = NonNullable<Awaited<ReturnType<ReturnType<typeof createResearchTrackerRepository>["read"]>>>;
