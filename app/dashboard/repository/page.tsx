import Link from "next/link";
import DashboardHeader from "@/components/dashboard/dashboard-header";

import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import { REPOSITORY_PAGE_SIZE } from "@/lib/constants/repository";
import {
    getPublishedResearch,
    getPublishedResearchFilterOptions,
} from "@/lib/services/repository.service";
import { parseRepositorySearchParams } from "@/lib/validations/repository";
import { repositoryHref } from "@/lib/repository-search";
import NavigationIcon from "@/components/dashboard/navigation-icon";
import RepositoryBrowser from "./RepositoryBrowser";
import styles from "./repository.module.css";

export default async function ResearchRepositoryPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const session = await requireRole([
        ROLE_IDS.ADMIN,
        ROLE_IDS.ADVISER,
        ROLE_IDS.STUDENT,
        ROLE_IDS.PANEL,
    ]);
    const criteria = parseRepositorySearchParams(await searchParams);
    const [results, filterOptions] = await Promise.all([
        getPublishedResearch(criteria),
        getPublishedResearchFilterOptions(),
    ]);
    const firstResult = results.total === 0
        ? 0
        : (results.page - 1) * REPOSITORY_PAGE_SIZE + 1;
    const lastResult = Math.min(results.page * REPOSITORY_PAGE_SIZE, results.total);
    const filtered = Boolean(criteria.search || criteria.category || criteria.schoolYear || criteria.strand);
    const returnQuery = repositoryHref(criteria, results.page).split("?")[1];

    return (
        <main className={`dashboard-page discovery-page ${session.roleId === ROLE_IDS.STUDENT || session.roleId === ROLE_IDS.ADMIN ? styles.studentRepository : ""}`}>
            <DashboardHeader title="Research Repository" email={session.email} description="Browse research approved by an Adviser and published by an Admin." />
            <p><Link className="context-back" href="/dashboard"><span aria-hidden="true">←</span>Back to Dashboard</Link></p>

            <RepositoryBrowser criteria={criteria} options={filterOptions}>

            <p aria-live="polite" className={styles.count}>Showing {firstResult}–{lastResult} of {results.total} research papers · Newest first</p>
            {results.items.length === 0 ? (
                <section aria-live="polite" className={styles.empty}>
                    <h2>{filtered ? "No matching research" : "No published research yet"}</h2>
                    <p>{filtered ? "Try another search or remove a filter." : "Approved research will appear here after publication by an Admin."}</p>
                    {filtered && <Link href="/dashboard/repository" replace scroll={false}>Reset filters</Link>}
                </section>
            ) : (
                <ul className={styles.list}>
                    {results.items.map((entry) => (
                        <li key={entry.paperId} className={styles.record}>
                            <NavigationIcon name="document" size={26} />
                            <div>
                            <h2>
                                <Link className="context-title" prefetch={false} href={`/dashboard/repository/${entry.paperId}${returnQuery ? `?from=${encodeURIComponent(returnQuery)}` : ""}`}>
                                    {entry.title}
                                </Link>
                            </h2>
                            <div className={styles.metadata}><span>{entry.groupName}</span><span>{entry.strand} · {entry.section} · {entry.schoolYear}</span>{entry.category && <span>{entry.category}</span>}</div>
                            <p className={styles.abstract}>{entry.abstract}</p>
                            {entry.keywords && <p className={styles.keywords}>Keywords: {entry.keywords}</p>}
                            {entry.publishedAt && <p className={styles.metadata}>Published {entry.publishedAt.toLocaleDateString("en-PH", { timeZone: "Asia/Manila" })}</p>}
                            <Link className="context-detail" prefetch={false} href={`/dashboard/repository/${entry.paperId}${returnQuery ? `?from=${encodeURIComponent(returnQuery)}` : ""}`} title={`View research ${entry.title}`}>View Research <span aria-hidden="true">→</span></Link>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {results.pageCount > 1 && (
                <nav aria-label="Repository result pages" className={styles.pagination}>
                    {results.page > 1 ? (
                        <Link rel="prev" prefetch={false} href={repositoryHref(criteria, results.page - 1)}>Previous</Link>
                    ) : <span aria-disabled="true">Previous</span>}
                    <span>Page {results.page} of {results.pageCount}</span>
                    {results.page < results.pageCount ? (
                        <Link rel="next" prefetch={false} href={repositoryHref(criteria, results.page + 1)}>Next</Link>
                    ) : <span aria-disabled="true">Next</span>}
                </nav>
            )}
            </RepositoryBrowser>
        </main>
    );
}
