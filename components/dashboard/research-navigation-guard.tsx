"use client";
import { useEffect } from "react";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import { PUSH_NAVIGATION_EVENT } from "@/lib/pwa/research-push-navigation";
import { RESEARCH_LOCATION_EVENT } from "@/lib/hooks/use-research-location";

const positionKey = "__thesishsResearchPosition";
// Survives module replacement: effect remounts must not stack live interceptors.
const ownerKey = Symbol.for("thesishs.research-history-guard");
/** Mounted once by the Student layout. Preserve Next state and the browser's Forward stack. */
export function installResearchHistoryGuard(win: Window, doc: Document, confirmLeave = confirmResearchNavigation) {
    const owner = win as Window & { [ownerKey]?: () => void };
    owner[ownerKey]?.();
    let active = true;
    const history = win.history;
    const native = (win as Window & { navigation?: EventTarget & { currentEntry?: { index: number } } }).navigation;
    const position = (state: unknown): number | undefined => state && typeof state === "object" && positionKey in state
        && Number.isInteger((state as Record<string, unknown>)[positionKey]) ? (state as Record<string, number>)[positionKey] : undefined;
    let current = position(history.state) ?? native?.currentEntry?.index ?? 0;
    let restoring = false, acceptedTraversal = false, acceptedDiscard = false, traversalDelta: number | undefined;
    if (doc.documentElement) doc.documentElement.dataset.researchNavigationGuard = "true";
    const pushState = history.pushState, replaceState = history.replaceState;
    const stamp = (state: unknown, index: number) => ({ ...(state && typeof state === "object" ? state : {}), [positionKey]: index });
    replaceState.call(history, stamp(history.state, current), "");
    const changed = () => { acceptedDiscard = false; win.dispatchEvent(new Event(RESEARCH_LOCATION_EVENT)); };
    const push: History["pushState"] = function (state, unused, url) {
        if (!active) return pushState.call(history, state, unused, url);
        pushState.call(history, stamp(state, current + 1), unused, url); current++; changed();
    };
    const replace: History["replaceState"] = function (state, unused, url) {
        if (!active) return replaceState.call(history, state, unused, url);
        replaceState.call(history, stamp(state, current), unused, url); changed();
    };
    history.pushState = push; history.replaceState = replace;
    const dirty = () => Boolean(doc.querySelector('[data-research-dirty="true"], [data-research-pending="true"]'));
    const click = (event: MouseEvent) => {
        acceptedDiscard = false;
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>('a[href]');
        if (!link || link.download || link.target && link.target !== "_self" || link.href === win.location.href) return;
        if (!confirmLeave()) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    const unload = (event: BeforeUnloadEvent) => {
        if (doc.querySelector('[data-research-pending="true"]') || dirty() && !acceptedDiscard) { event.preventDefault(); event.returnValue = ""; }
    };
    const discarded = () => { acceptedDiscard = true; };
    const input = () => { acceptedDiscard = false; };
    const pushed = (event: Event) => { if (!confirmLeave()) event.preventDefault(); };
    const traverse = (event: Event) => {
        const navigation = event as Event & { navigationType?: string; destination?: { index: number } };
        if (navigation.navigationType !== "traverse" || restoring) return;
        traversalDelta = navigation.destination && native?.currentEntry ? native.currentEntry.index - navigation.destination.index : undefined;
        if (!event.cancelable) return; // popstate still provides the fallback; API presence alone is insufficient.
        acceptedTraversal = confirmLeave();
        if (!acceptedTraversal) event.preventDefault();
    };
    const pop = (event: PopStateEvent) => {
        const next = position(event.state) ?? native?.currentEntry?.index;
        if (restoring) { restoring = false; if (next !== undefined) current = next; changed(); return; }
        if (acceptedTraversal) { acceptedTraversal = false; if (next !== undefined) current = next; changed(); return; }
        if (dirty() && !confirmLeave()) {
            event.stopImmediatePropagation(); restoring = true;
            // All entries created during this persistent boundary are stamped. An older,
            // unmarked predecessor is reached by Back; cross-document exits use beforeunload.
            const delta = next === undefined ? traversalDelta ?? 1 : current - next;
            if (delta) history.go(delta); else restoring = false;
            return;
        }
        if (next !== undefined) current = next;
        traversalDelta = undefined; changed();
    };
    doc.addEventListener("click", click, true);
    doc.addEventListener("thesishs:discard-research", discarded);
    doc.addEventListener("input", input, true);
    win.addEventListener("beforeunload", unload);
    win.addEventListener("popstate", pop, true);
    win.addEventListener(PUSH_NAVIGATION_EVENT, pushed);
    native?.addEventListener("navigate", traverse);
    const cleanup = () => {
        if (!active) return;
        active = false;
        doc.removeEventListener("click", click, true); win.removeEventListener("beforeunload", unload);
        doc.removeEventListener("thesishs:discard-research", discarded); doc.removeEventListener("input", input, true);
        if (doc.documentElement) delete doc.documentElement.dataset.researchNavigationGuard;
        win.removeEventListener("popstate", pop, true); win.removeEventListener(PUSH_NAVIGATION_EVENT, pushed);
        native?.removeEventListener("navigate", traverse);
        if (history.pushState === push) history.pushState = pushState;
        if (history.replaceState === replace) history.replaceState = replaceState;
        if (owner[ownerKey] === cleanup) delete owner[ownerKey];
    };
    owner[ownerKey] = cleanup;
    return cleanup;
}
export default function ResearchNavigationGuard() {
    useEffect(() => installResearchHistoryGuard(window, document), []);
    return null;
}
