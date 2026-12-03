"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";

export default function ResearchNavigationGuard() {
    const pathname = usePathname(), search = useSearchParams();
    useEffect(() => {
        const currentUrl = window.location.href, currentState = window.history.state;
        const dirty = () => Boolean(document.querySelector('[data-research-dirty="true"], [data-research-pending="true"]'));
        const click = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
            const link = event.target.closest<HTMLAnchorElement>('a[href]');
            if (!link || link.download || link.target && link.target !== "_self" || link.href === window.location.href) return;
            if (!confirmResearchNavigation()) { event.preventDefault(); event.stopImmediatePropagation(); }
        };
        const unload = (event: BeforeUnloadEvent) => { if (dirty()) { event.preventDefault(); event.returnValue = ""; } };
        const pop = (event: PopStateEvent) => {
            if (!dirty()) return;
            // Stop the client router before it unmounts a dirty form. Restore its
            // existing state/URL on rejection; accepted traversal loads its target.
            const destination = window.location.href;
            event.stopImmediatePropagation();
            window.history.pushState(currentState, "", currentUrl);
            if (confirmResearchNavigation()) window.location.assign(destination);
        };
        document.addEventListener("click", click, true);
        window.addEventListener("beforeunload", unload);
        window.addEventListener("popstate", pop, true);
        return () => { document.removeEventListener("click", click, true); window.removeEventListener("beforeunload", unload); window.removeEventListener("popstate", pop, true); };
    }, [pathname, search]);
    return null;
}
