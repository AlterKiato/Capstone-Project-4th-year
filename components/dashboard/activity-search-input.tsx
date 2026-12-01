"use client";

import { useEffect, useRef } from "react";
import type { AdminActivityQuery } from "@/lib/validations/admin-activity";

export default function ActivitySearchInput({ query: { q, category, page } }: { query: AdminActivityQuery }) {
    const input = useRef<HTMLInputElement>(null);
    // Restore URL-authoritative text on filter/page navigation, including same-q history entries.
    // Ordinary rerenders leave unsubmitted text alone.
    useEffect(() => {
        if (input.current) input.current.value = q;
    }, [q, category, page]);

    return <input ref={input} type="search" name="q" maxLength={100} defaultValue={q} placeholder="Event, actor name or user ID" />;
}
