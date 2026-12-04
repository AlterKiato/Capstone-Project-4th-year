"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { logoutAction } from "@/lib/actions/auth.action";
import { logoutWithResearchPushCleanup } from "@/lib/pwa/research-push-client";
import { clearResearchDemoDrafts } from "@/lib/ai/research-demo-draft";
import { clearMessagingSession, messagingNavigationState } from "@/lib/messaging/messaging-client";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";

/**
 * Displays a button that logs out the current user.
 */
export default function LogoutButton({ icon, labelClassName, className }: { icon?: React.ReactNode; labelClassName?: string; className?: string }) {
    const router = useRouter();

    const [isPending, startTransition] = useTransition();

    /**
     * Deletes the current user's session and redirects
     * them to the login page.
     */
    function handleLogout() {
        const messages = messagingNavigationState();
        if (messages.pending) { window.alert("Please wait for the current message request before logging out."); return; }
        if (!confirmResearchNavigation(document, messages.dirty)) return;
        startTransition(async () => {
            // Confirm before clearing drafts or ending the current session.
            clearResearchDemoDrafts();
            clearMessagingSession();
            await logoutWithResearchPushCleanup(logoutAction);

            router.push("/login");
            router.refresh();
        });
    }

    return (
        <button
            type="button"
            className={className}
            aria-label={isPending ? "Logging out..." : "Logout"}
            title="Logout"
            onClick={handleLogout}
            disabled={isPending}
        >
            {icon}<span className={labelClassName}>{isPending ? "Logging out..." : "Logout"}</span>
        </button>
    );
}
