export const PAGE_REFRESH_MS = 60_000;

// Exact information routes only: no users/forms, workspaces, PDFs or AI pages.
export function automaticallyRefreshRoute(path: string) {
    return ['/dashboard/student', '/dashboard/student/group', '/dashboard/student/submissions', '/dashboard/adviser',
        '/dashboard/adviser/groups', '/dashboard/adviser/submissions', '/dashboard/admin',
        '/dashboard/admin/groups', '/dashboard/announcements'].includes(path);
}

export function pageRefreshBlocked(root: Document = document) {
    return !!root.querySelector('[role="dialog"], dialog[open], [aria-modal="true"], [data-research-dirty="true"], [data-research-pending="true"], [data-page-refresh-paused="true"], [aria-busy="true"]') ||
        !!root.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
}

// One timer and one pending callback. No catch-up bursts, background traffic or retry loop.
export function schedulePageRefresh(refresh: () => void | Promise<void>, canRefresh: () => boolean,
    lastAt: number, attempted: (at: number) => void) {
    let disposed = false, running = false, timer: number | undefined;
    const clear = () => { if (timer !== undefined) window.clearTimeout(timer); timer = undefined; };
    const arm = () => {
        clear();
        if (!disposed && !document.hidden) timer = window.setTimeout(() => { void tick(); }, PAGE_REFRESH_MS);
    };
    async function tick() {
        if (disposed || document.hidden || running) return;
        if (Date.now() - lastAt < PAGE_REFRESH_MS || !canRefresh()) { arm(); return; }
        running = true; clear(); lastAt = Date.now(); attempted(lastAt);
        try { await refresh(); } catch { /* Existing page/manual controls own errors. */ }
        finally { running = false; arm(); }
    }
    const visible = () => { clear(); if (!document.hidden) { void tick(); } };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', visible);
    void tick();
    return () => { disposed = true; clear(); document.removeEventListener('visibilitychange', visible); window.removeEventListener('focus', visible); };
}
