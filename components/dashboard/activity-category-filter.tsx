"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function ActivityCategoryFilter({ category, children }: { category: string; children: ReactNode }) {
    const select = useRef<HTMLSelectElement>(null);
    // Keep the native selection aligned with URL changes, including Back/Forward.
    useEffect(() => {
        if (select.current) select.current.value = category;
    }, [category]);

    return <select ref={select} name="category" defaultValue={category} aria-describedby="activity-filter-help"
        onChange={event => event.currentTarget.form?.requestSubmit()}>
        {children}
    </select>;
}
