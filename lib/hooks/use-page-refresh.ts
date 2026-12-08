"use client";
import { useEffect, useRef } from "react";
import { pageRefreshBlocked, schedulePageRefresh } from "@/lib/page-refresh";

export function usePageRefresh(refresh: () => void | Promise<void>, enabled = true,
    canRefresh: () => boolean = () => true, key = "page") {
    const latest = useRef({ refresh, canRefresh });
    const visits = useRef(new Map<string, number>());
    useEffect(() => { latest.current = { refresh, canRefresh }; }, [refresh, canRefresh]);
    useEffect(() => {
        if (!enabled) return;
        const last = visits.current.get(key) ?? Date.now();
        visits.current.set(key, last);
        return schedulePageRefresh(() => latest.current.refresh(),
            () => !pageRefreshBlocked() && latest.current.canRefresh(), last,
            at => { visits.current.set(key, at); });
    }, [enabled, key]);
}
