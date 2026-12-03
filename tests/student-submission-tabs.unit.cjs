/* eslint-disable @typescript-eslint/no-require-imports */
// Actual StudentResearch SSR with seeded tab state and shared-component boundaries.
// No effects, browser, server actions, accounts or database access.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { build } = require('esbuild');
const compiled = build({ write: false, outfile: 'tabs.cjs', bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react', 'react-dom/server'],
    stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `export{default}from'./components/dashboard/student-research';` }, plugins: [{ name: 'tab-boundaries', setup(b) {
        b.onLoad({ filter: /[\\/]student-research\.tsx$/ }, args => ({ contents: fs.readFileSync(args.path, 'utf8').replace('from "react"', 'from "fixture-hooks"'), loader: 'tsx', resolveDir: path.dirname(args.path) }));
        b.onResolve({ filter: /^fixture-hooks$|^next\/(navigation|link)$|^@\/lib\/actions\// }, args => ({ path: args.path, namespace: 'fixture' }));
        b.onResolve({ filter: /^\.\/(quick-milestone-panel|research-navigation-guard|revision-checklist|submission-upload-dialog|student-feedback-dialog|student-evaluation-dialog|research-dialog)$|DownloadSubmissionButton$/ }, args => ({ path: args.path, namespace: 'fixture' }));
        b.onLoad({ filter: /.*/, namespace: 'fixture' }, args => ({ loader: 'tsx', resolveDir: process.cwd(), contents: args.path === 'fixture-hooks'
            ? `export function useState(){return [globalThis.__tabStates.shift(),()=>{}]}export function useRef(v){return {current:v}}export function useEffect(){}`
            : args.path === 'next/navigation' ? `export function useRouter(){return {}}`
                : args.path === 'next/link' ? `export default function Link({prefetch,children,...props}){return <a {...props}>{children}</a>}`
                    : args.path.includes('/actions/') ? `export function createStudentResearchAction(){throw Error('No action allowed')}`
                        : `export default function Boundary({paperId}){return <p data-shared-boundary="${args.path}" data-paper={paperId}>Shared content</p>}` }));
    } }] }).then(result => { const mod = { exports: {} }; new Function('require', 'module', 'exports', result.outputFiles.find(f => f.path.endsWith('.cjs')).text)(require, mod, mod.exports); return mod.exports.default; });

async function render(tab, { group = true, project = false, selected } = {}) {
    const Component = await compiled;
    globalThis.__tabStates = ['', selected ?? (project ? 10 : undefined), null, false, null, null, false, undefined, tab, { history: true, revisions: tab === 'revisions' }, null];
    return renderToStaticMarkup(React.createElement(Component, { workspace: { groups: group ? [{ id: 1, groupName: 'Synthetic Group' }] : [],
        projects: project ? [{ id: 10, groupId: 1, title: 'Synthetic project', status: 'Draft', abstract: 'Synthetic abstract' }] : [], submissions: [] }, target: {} }));
}
function activePanel(html, tab) {
    const id = tab === 'progress' ? 'research-progress' : 'research-revisions-panel';
    const match = html.match(new RegExp(`<div id="${id}"([^>]*)>([\\s\\S]*?)</div>`));
    assert.ok(match); assert.doesNotMatch(match[1], /hidden=/); return match[2];
}
for (const tab of ['revisions']) {
    test(`${tab}: no project explains the missing content without mounting a paper reader`, async () => {
        const html = await render(tab); assert.match(activePanel(html, tab), /Create a research project first/);
        assert.match(html, /role="tab"[^>]*aria-selected="true"/); assert.doesNotMatch(html, /data-shared-boundary/);
    });
    test(`${tab}: no group gives assignment guidance; created-project loading stays distinct`, async () => {
        assert.match(activePanel(await render(tab, { group: false }), tab), /assign you to a research group/);
        assert.doesNotMatch(activePanel(await render(tab, { selected: 42 }), tab), /Create a research project first/);
        assert.match(activePanel(await render(tab, { selected: 42 }), tab), /Loading the created research project/);
    });
    test(`${tab}: selected project mounts the existing shared content with the exact paper ID`, async () => {
        const html = activePanel(await render(tab, { project: true }), tab);
        assert.match(html, new RegExp(`data-shared-boundary="./${tab === 'progress' ? 'research-progress' : 'revision-checklist'}" data-paper="10"`));
        assert.doesNotMatch(html, /Create a research project first/);
    });
}
