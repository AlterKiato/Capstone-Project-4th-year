"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { resolveLocalDeveloperAccount } from "@/lib/services/local-developer-access.service";
import { createSession } from "@/lib/auth/session";
import { deletePendingVerification } from "@/lib/auth/pending-verification";

export async function localDeveloperLoginAction(_previous: { message: string }, formData: FormData) {
    const requestHeaders = await headers();
    const result = await resolveLocalDeveloperAccount(formData.get("account"), requestHeaders.get("host"), requestHeaders.get("origin"));
    if (!result.success) return { message: result.message };
    try {
        await createSession(result.account);
        await deletePendingVerification();
    } catch { return { message: "Unable to create the local session. Please check the local configuration." }; }
    redirect("/dashboard");
}
