/* eslint-disable @typescript-eslint/no-require-imports */
// Essential pure/SSR presentation checks with seeded hook state; no effects,
// browser, database, provider, application server or hosted operations.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { build } = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const compiled = build({ write: false, outfile: 'student-tracker.cjs', bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react-dom/server'],
    stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `export{default as Tracker}from'./components/dashboard/student-research-tracker';export{default as Progress}from'./components/dashboard/research-progress';export{default as Ring}from'./components/dashboard/verified-milestone-ring';export*from'./lib/student-tracker-view';` },
    plugins: [{ name: 'presentation-boundaries', setup(b) {
        b.onLoad({ filter: /[\\/](student-research-tracker|research-progress)\.tsx$/ }, args => ({ contents: fs.readFileSync(args.path, 'utf8').replace('from "react"', 'from "fixture-hooks"'), loader: 'tsx', resolveDir: require('node:path').dirname(args.path) }));
        b.onResolve({ filter: /^fixture-hooks$|^next\/navigation$|^@\/lib\/actions\// }, args => ({ path: args.path, namespace: 'fixture' }));
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ contents: args.path === 'fixture-hooks'
            ? `export function useState(){return [globalThis.__trackerStates.shift(),()=>{}]}export function useEffect(){}export function useId(){return 'synthetic-tracker'}export function useRef(value){return {current:value}}`
            : args.path === 'next/navigation' ? `export function useRouter(){return {push(){throw Error('No navigation during SSR')}}}`
                : `export function readResearchTrackerAction(){throw Error('No effects allowed')}export function readResearchProgressAction(){throw Error('No effects allowed')}export function mutateResearchProgressAction(){throw Error('No mutations allowed')}export function rememberStudentProjectAction(){throw Error('No effects allowed')}`, loader: 'tsx' }));
    } }] }).then(result => {
    const mod = { exports: {} }; new Function('require', 'module', 'exports', result.outputFiles.find(f => f.path.endsWith('.cjs')).text)(require, mod, mod.exports); return mod.exports;
});
const project = id => ({ id, title: `Research project ${id}`, groupName: 'Synthetic Group' });
const state = patch => ({ projects: [], page: 1, hasMore: false, loaded: true, error: '', ...patch });
const milestone = patch => ({ id: 1, paperId: 10, title: 'Research proposal', dueDate: '2026-12-01', effectiveDueDate: '2026-12-03', revision: 1, submissionId: null, verifiedBy: null, verifiedAt: null, evidence: null, canMutate: true, verificationType: 'manual', description: 'Prepare a proposal.', completionCriteria: 'Meet the approved requirements.', ...patch });
const progress = milestones => ({ milestones, today: '2026-12-03', submissions: [], canManage: false, canCreate: false, readOnly: false });
async function trackerHtml(data, selected) { const m = await compiled; globalThis.__trackerStates = [data, false, { page: 1, attempt: 0 }]; return renderToStaticMarkup(React.createElement(m.Tracker, { initialPaperId: selected })); }
async function progressHtml(data, presentation = 'student', error = '') { const m = await compiled; globalThis.__trackerStates = [data, false, error, null, 0]; return renderToStaticMarkup(React.createElement(m.Progress, { paperId: 10, presentation })); }

test('project selection uses loaded authorized choices, supports bounded continuation and excludes guessed IDs', async () => {
    const m = await compiled, first = Array.from({ length: 25 }, (_, i) => project(i + 1));
    assert.equal(m.selectedStudentTrackerProject(first, undefined, true).id, 1);
    assert.equal(m.selectedStudentTrackerProject(first, 25, true).id, 25);
    assert.equal(m.selectedStudentTrackerProject(first, 26, true), undefined);
    const merged = m.appendStudentTrackerProjects(first, [project(25), project(26)]);
    assert.equal(merged.length, 26); assert.equal(m.selectedStudentTrackerProject(merged, 26, false).id, 26);
    assert.equal(m.selectedStudentTrackerProject(first, 999, false).id, 1);
    assert.equal(m.selectedStudentTrackerProject([], 999, false), undefined);
    const html = await trackerHtml(state({ projects: first, hasMore: true }), 26);
    assert.match(html, /Load more projects/); assert.match(html, /not among the loaded choices/); assert.doesNotMatch(html, /Research Progress<\/h2>/);
});
test('Student route and view omit institutional filters, aggregates, pagination, templates and queue', async () => {
    const html = await trackerHtml(state({ projects: [project(10), project(20)] }), 20);
    assert.match(html, /value="20" selected=""/); assert.match(html, /Research project 20<\/h3>/);
    for (const label of ['Apply cohort filters', 'Group school year', 'Group strand', 'Group section', 'Unconfigured papers', 'Tracker pages', 'Template management', 'Verification queue']) assert.ok(!html.includes(label), label);
    const route = fs.readFileSync('app/dashboard/student/tracker/page.tsx', 'utf8');
    assert.match(route, /StudentResearchTracker/); assert.doesNotMatch(route, /<ResearchTracker /);
    assert.match(fs.readFileSync('components/dashboard/student-research-tracker.tsx', 'utf8'), /router\.push\(`\/dashboard\/student\/tracker\?paper=\$\{next.id\}`/);
});
test('no projects, query failure and missing link states do not imply unconfigured or zero progress', async () => {
    const none = await trackerHtml(state()); assert.match(none, /No authorized research projects/); assert.doesNotMatch(none, /progressbar|Showing the first/);
    const failed = await trackerHtml(state({ loaded: false, error: 'Synthetic query failure' }));
    assert.match(failed, /role="alert"[^>]*>Synthetic query failure/); assert.doesNotMatch(failed, /No authorized research projects/);
    const progressFailure = await progressHtml(null, 'student', 'Synthetic progress failure'); assert.match(progressFailure, /role="alert"/); assert.doesNotMatch(progressFailure, /progressbar|not configured/);
});
test('unconfigured project has no ring while configured zero progress is an honest zero percent', async () => {
    const unconfigured = await progressHtml(progress([])); assert.match(unconfigured, /Milestones are not configured/); assert.doesNotMatch(unconfigured, /progressbar/);
    const zero = await progressHtml(progress([milestone()])); assert.match(zero, /aria-valuetext="0 of 1 milestones verified, 0%"/); assert.match(zero, /0 \/ 1 verified/);
});
test('shared completion and independent effective-deadline overdue states are retained', async () => {
    const html = await progressHtml(progress([milestone({ verificationType: 'manuscript', submissionId: 7, verifiedBy: 2, verifiedAt: '2026-12-01T00:00:00Z', effectiveDueDate: '2026-12-02', evidence: { id: 7, paperId: 10, version: 'v2', status: 'Approved' } }),
        milestone({ id: 2, pendingAttempt: { notes: 'Please verify.' } })]));
    assert.match(html, /1 of 2 milestones verified, 50%/); assert.match(html, /Completed/); assert.match(html, /Overdue/);
    assert.match(html, /Awaiting verification<\/dt><dd>1/); assert.match(html, /Overdue requirements<\/dt><dd>1/);
    assert.match(html, /<ol class=/); assert.match(html, /Requirement details/); assert.match(html, /Completion criteria:/);
    assert.match(html, /datetime="2026-12-02"/i); assert.match(html, /Evidence: v2/);
});
test('shared returned-request/evidence controls remain, and default Main presentation retains its list and summary', async () => {
    const returned = await progressHtml(progress([milestone({ attempts: [{ id: 8, state: 'Returned', notes: 'Initial notes', requestedAt: '2026-12-01T00:00:00Z', returnReason: 'Add detail', verificationNotes: 'Adviser feedback' }] })]));
    assert.match(returned, /Resubmit request/); assert.match(returned, /Returned: Add detail/); assert.match(returned, /Main verification notes: Adviser feedback/);
    const evidence = progress([milestone({ verificationType: 'manuscript', submissionId: 7 })]); evidence.submissions = [{ id: 7, paperId: 10, version: 'v1', status: 'Approved' }];
    assert.match(await progressHtml(evidence), /aria-label="Replace evidence for Research proposal"/);
    evidence.milestones[0].submissionId = null;
    assert.match(await progressHtml(evidence), /aria-label="Link evidence for Research proposal"/);
    assert.match(await progressHtml(progress([milestone()])), /aria-label="Request verification for Research proposal"/);
    assert.match(returned, /aria-label="Resubmit request for Research proposal"/);
    const fallback = await progressHtml(progress([milestone({ verificationType: 'manuscript' })]));
    assert.match(fallback, /aria-label="View submissions for Research proposal"/);
    assert.match(fallback, />View submissions<\/a>/);
    assert.match(fallback, /href="\/dashboard\/student\/submissions\?project=10"/);
    const main = await progressHtml(progress([milestone()]), 'default'); assert.match(main, /<ul class=/); assert.doesNotMatch(main, /progressbar|Requirement details/);
    assert.match(fs.readFileSync('components/dashboard/research-progress.tsx', 'utf8'), /I understand replacing this evidence clears completion/);
    assert.match(fs.readFileSync('components/dashboard/research-progress-widget.tsx', 'utf8'), /<VerifiedMilestoneRing completed=\{summary.completed\} total=\{summary.total\}/);
});
