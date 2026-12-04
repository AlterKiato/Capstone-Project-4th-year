"use client";
import { useSyncExternalStore } from "react";

export const RESEARCH_LOCATION_EVENT = "thesishs:research-location";
function subscribe(changed: () => void) {
    let active = true, queued = false;
    const notify = () => {
        if (queued) return;
        queued = true;
        // Next's HistoryUpdater writes history in useInsertionEffect. A synchronous
        // external-store callback there schedules a forbidden React update.
        queueMicrotask(() => { queued = false; if (active) changed(); });
    };
    window.addEventListener("popstate", notify);
    window.addEventListener("hashchange", notify);
    window.addEventListener(RESEARCH_LOCATION_EVENT, notify);
    return () => { active = false; window.removeEventListener("popstate", notify); window.removeEventListener("hashchange", notify); window.removeEventListener(RESEARCH_LOCATION_EVENT, notify); };
}
export function useResearchLocation() {
    return useSyncExternalStore(subscribe, () => window.location.href, () => "");
}
/** Existing Next History integration updates URL state without reloading response editors. */
export function replaceResearchUrl(update: (url: URL) => void) {
    const url = new URL(window.location.href); update(url);
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event(RESEARCH_LOCATION_EVENT));
}
