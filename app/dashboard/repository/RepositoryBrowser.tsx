"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { parseRepositorySearchParams } from "@/lib/validations/repository";
import { repositoryHref } from "@/lib/repository-search";
import type { RepositorySearchCriteria } from "@/types/repository";
import styles from "./repository.module.css";

type Field = "search" | "category" | "schoolYear" | "strand";
type Options = { categories: string[]; schoolYears: string[]; strands: string[] };

export default function RepositoryBrowser({ criteria, options, children }: {
    criteria: RepositorySearchCriteria; options: Options; children: ReactNode;
}) {
    const router = useRouter();
    const [draft, setDraft] = useState(criteria);
    const latest = useRef(criteria);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const requested = useRef<string | null>(null);
    const composing = useRef(false);
    const [debouncing, setDebouncing] = useState(false);
    const [pending, startTransition] = useTransition();
    const committedHref = repositoryHref(criteria);
    const cancelTimer = useCallback(() => {
        clearTimeout(timer.current);
        timer.current = undefined;
        setDebouncing(false);
    }, []);

    useEffect(() => {
        // Our own commits must not replace text typed while that request was in flight.
        if (requested.current === committedHref) { requested.current = null; return; }
        if (requested.current !== null) return;
        cancelTimer();
        latest.current = criteria;
        setDraft(criteria);
    }, [committedHref, criteria, cancelTimer]);

    useEffect(() => {
        const leaving = () => { cancelTimer(); requested.current = null; };
        const followLink = (event: MouseEvent) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
            if (link && link.target !== "_blank" && !link.hasAttribute("download")) leaving();
        };
        window.addEventListener("popstate", leaving);
        document.addEventListener("click", followLink, true);
        return () => {
            clearTimeout(timer.current);
            window.removeEventListener("popstate", leaving);
            document.removeEventListener("click", followLink, true);
        };
    }, [cancelTimer]);

    function apply(next: RepositorySearchCriteria) {
        cancelTimer();
        const normalized = parseRepositorySearchParams({ ...next, page: "1" });
        latest.current = normalized;
        setDraft(normalized);
        const href = repositoryHref(normalized);
        if (href === requested.current || href === committedHref && requested.current === null) return;
        requested.current = href;
        startTransition(() => router.replace(href, { scroll: false }));
    }
    function change(field: Field, value: string, immediate = true) {
        cancelTimer();
        const next = { ...latest.current, [field]: value, page: 1 };
        latest.current = next;
        setDraft(next);
        if (immediate) apply(next);
        else {
            setDebouncing(true);
            if (!composing.current) timer.current = setTimeout(() => apply(latest.current), 400);
        }
    }
    const filters = [
        { field: "category", label: "Category", values: options.categories },
        { field: "schoolYear", label: "School year", values: options.schoolYears },
        { field: "strand", label: "Strand", values: options.strands },
    ] as const;
    const active = ([{ field: "search", label: "Search" }, ...filters] as const).filter(item => draft[item.field]);
    const busy = pending || debouncing;
    return <>
        <section className={styles.filters} aria-label="Search published research">
            <form className={styles.form} onSubmit={event => { event.preventDefault(); apply(latest.current); }}>
                <label className={styles.search}>Search research
                    <span className={styles.searchControl}>
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" /></svg>
                        <input type="search" name="search" maxLength={200} autoComplete="off" placeholder="Title, abstract or keywords" value={draft.search}
                            onChange={event => change("search", event.target.value, false)}
                            onCompositionStart={() => { composing.current = true; cancelTimer(); }}
                            onCompositionEnd={event => { composing.current = false; change("search", event.currentTarget.value, false); }} />
                    </span>
                </label>
                {filters.map(({ field, label, values }) => <label key={field}>{label}
                    <select name={field} value={draft[field]} onChange={event => change(field, event.target.value)}>
                        <option value="">All {label.toLowerCase() === "category" ? "categories" : field === "schoolYear" ? "school years" : "strands"}</option>
                        {draft[field] && !values.includes(draft[field]) && <option value={draft[field]}>{draft[field]}</option>}
                        {values.map(value => <option key={value} value={value}>{value}</option>)}
                    </select>
                </label>)}
            </form>
            {active.length > 0 && <div className={styles.active} aria-label="Active search and filters">
                {active.map(({ field, label }) => <button key={field} type="button" aria-label={`Remove ${label}: ${draft[field]}`} onClick={() => change(field, "")}>{label}: {draft[field]} <span aria-hidden="true">×</span></button>)}
                <button type="button" className={styles.reset} onClick={() => apply(parseRepositorySearchParams({}))}>Reset filters</button>
            </div>}
        </section>
        <p role="status" className={styles.pending}>{busy ? "Updating results…" : ""}</p>
        <div className={styles.results} aria-busy={busy} inert={busy}>{children}</div>
    </>;
}
