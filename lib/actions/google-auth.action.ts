"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { beginGoogleAuthentication, disconnectGoogle, type GoogleActionResult } from "@/lib/services/google-auth.service";

export async function signInGoogleAction(_previous: GoogleActionResult, _data: FormData): Promise<GoogleActionResult> {
    void _previous; void _data;
    const result = await beginGoogleAuthentication("login");
    if (result.success && result.destination) redirect(result.destination);
    return { success: false, message: result.message };
}
export async function connectGoogleAction(_previous: GoogleActionResult, data: FormData): Promise<GoogleActionResult> {
    const result = await beginGoogleAuthentication("link", data.get("password"));
    if (result.success && result.destination) redirect(result.destination);
    return { success: false, message: result.message };
}
export async function disconnectGoogleAction(_previous: GoogleActionResult, data: FormData): Promise<GoogleActionResult> {
    const result = await disconnectGoogle(data.get("password"));
    if (result.success) {
        try { revalidatePath("/dashboard/settings"); }
        catch { return { ...result, message: "Google disconnected. Refresh Settings to update the connection status." }; }
    }
    return result;
}
