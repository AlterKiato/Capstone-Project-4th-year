import "server-only";
import { z } from "zod";
import { localDeveloperAccessEnabled, localDeveloperRequestAllowed } from "@/lib/auth/local-developer-access";
import { ROLE_IDS } from "@/lib/auth/roles";
import { findUserById, findUsersByRoleId } from "@/lib/repositories/user.repository";
import { findCurrentMainAdviserId } from "@/lib/repositories/research-supervision.repository";
import type { AuthTokenPayload } from "@/types/auth";

const targetSchema = z.enum(["admin", "mra"]);
type Result = { success: true; account: AuthTokenPayload } | { success: false; message: string };

export async function resolveLocalDeveloperAccount(target: unknown, host: string | null, origin: string | null): Promise<Result> {
    if (!localDeveloperAccessEnabled(process.env) || !localDeveloperRequestAllowed(host, origin))
        return { success: false, message: "Developer sign-in is available only on localhost in local development." };
    const parsed = targetSchema.safeParse(target);
    if (!parsed.success) return { success: false, message: "Choose Admin or MRA." };
    try {
        let userId: number | null;
        if (parsed.data === "mra") {
            userId = await findCurrentMainAdviserId();
        } else {
            const admins = (await findUsersByRoleId(ROLE_IDS.ADMIN)).filter(user => user.isActive);
            // Optional server-only selector when a local database contains multiple Admins.
            const email = process.env.THESISHS_LOCAL_DEVELOPER_ADMIN_EMAIL?.trim().toLowerCase();
            const candidates = email ? admins.filter(user => user.email.toLowerCase() === email) : admins;
            if (candidates.length !== 1) return { success: false, message: "Select one active local Admin using THESISHS_LOCAL_DEVELOPER_ADMIN_EMAIL." };
            userId = candidates[0].id;
        }
        const user = userId ? await findUserById(userId) : null;
        const expectedRole = parsed.data === "admin" ? ROLE_IDS.ADMIN : ROLE_IDS.ADVISER;
        if (!user?.isActive || user.roleId !== expectedRole)
            return { success: false, message: "The selected account is unavailable. Check its active status and MRA designation." };
        return { success: true, account: { userId: user.id, email: user.email, roleId: user.roleId } };
    } catch {
        return { success: false, message: "Developer sign-in is unavailable. Check the local database before trying again." };
    }
}
