import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { getDashboardAccount } from "./dashboard-account.service";
import { getStudentResearchProjects } from "./student-research.service";
import { ACTIVE_PROJECT_COOKIE, activeProjectTarget } from "@/lib/student-active-project";

export async function studentActiveProject(projects: { id: number; archivedAt?: unknown }[], explicit: string | string[] | undefined) {
    const account = await getDashboardAccount();
    if (!account || account.roleId !== 3) return { studentId: 0, target: explicit };
    const jar = await cookies();
    return { studentId: account.id, target: activeProjectTarget(account.id, projects, explicit, jar.get(ACTIVE_PROJECT_COOKIE)?.value) };
}

const inputSchema = z.object({ studentId: z.number().int().positive().max(2147483647), projectId: z.number().int().positive().max(2147483647).nullable() }).strict();
export async function rememberStudentProject(input: unknown) {
    const parsed = inputSchema.safeParse(input), account = await getDashboardAccount();
    if (!parsed.success || !account || account.roleId !== 3 || parsed.data.studentId !== account.id) return { success: false };
    const directory = await getStudentResearchProjects(account.id);
    if (!directory.success) return { success: false };
    if (parsed.data.projectId === null) {
        const jar = await cookies();
        if (!directory.data?.length) jar.delete(ACTIVE_PROJECT_COOKIE);
        return { success: true };
    }
    if (!directory.data?.some(project => project.id === parsed.data.projectId && !project.archivedAt)) return { success: false };
    const jar = await cookies(), value = `${account.id}:${parsed.data.projectId}`;
    if (jar.get(ACTIVE_PROJECT_COOKIE)?.value !== value) jar.set(ACTIVE_PROJECT_COOKIE, value, {
        httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
    });
    return { success: true };
}
