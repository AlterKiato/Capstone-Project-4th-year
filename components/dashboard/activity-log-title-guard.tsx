"use client";

import { useEffect } from "react";

/** Bridge the brief empty-title gap while Next replaces metadata on this route. */
export default function ActivityLogTitleGuard({ pathname }: { pathname: string }) {
    useEffect(() => {
        let lastTitle = document.title;
        let fallback: HTMLTitleElement | null = null;
        const preserveTitle = () => {
            // Do not carry the Activity Logs title into a different destination.
            if (window.location.pathname !== pathname) {
                fallback?.remove();
                fallback = null;
                return;
            }
            const current = [...document.head.querySelectorAll("title")]
                .find(element => element !== fallback && element.textContent?.trim());
            if (current) {
                lastTitle = current.textContent ?? lastTitle;
                fallback?.remove();
                fallback = null;
            } else if (lastTitle.trim() && !fallback?.isConnected) {
                fallback = document.createElement("title");
                fallback.setAttribute("data-activity-log-title-fallback", "");
                fallback.textContent = lastTitle;
                document.head.append(fallback);
            }
        };
        const observer = new MutationObserver(preserveTitle);
        observer.observe(document.head, { childList: true, subtree: true, characterData: true });
        preserveTitle();
        return () => {
            observer.disconnect();
            fallback?.remove();
        };
    }, [pathname]);
    return null;
}
