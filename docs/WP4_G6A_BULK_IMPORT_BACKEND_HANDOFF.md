# WP4-G.6A Academic Section Bulk Import backend

Reconciled 2026-11-29: backend and frontend integration are complete for the accepted local WP4-G.6 scope. Owner-reported acceptance is **12/12 functional** and **5/5 visual**, including four sections successfully imported with one duplicate skipped. Offline verification and G.7 actual PostgreSQL integrity verification are separate evidence classes below. No additional dependency, migration, configuration or manual Add Section behavior change was needed for Bulk Import; academic foundation migration 0029 was already applied locally. See [the consolidated WP4-G closure](WP4_G_CONSOLIDATED_CLOSURE.md).

## Integration contract

- Template: authenticated Admin `GET /api/admin/academic-sections/template`. Downloads `Academic_Sections_Template.xlsx`, XLSX content type, private/no-store, `Vary: Cookie`, nosniff. Denial is HTTP 403; generation failure is 503.
- Preview: `previewAcademicSectionImportAction(form: FormData)` from `lib/actions/academic-section-import.actions.ts`. Set exactly one `file` field to the selected browser `File`.
- Confirm: `confirmAcademicSectionImportAction(form: FormData)` from the same module. Resubmit that same `File` in `file`, plus the preview's opaque `confirmationToken` string. No normalized values, counts, actor IDs or classifications are accepted as authority.
- Client-safe types and constants: `lib/academic-section-import/types.ts` exports `AcademicImportRow`, `AcademicImportPreview`, `AcademicImportFailure`, `AcademicImportPreviewResult`, `AcademicImportConfirmResult`, `ACADEMIC_IMPORT_MAX_BYTES` (1,048,576), and `ACADEMIC_IMPORT_MAX_ROWS` (200). `ParsedAcademicRow` is a parser/internal type.

```ts
const data = new FormData();
data.set("file", selectedFile);
const result = await previewAcademicSectionImportAction(data);
// Keep the selected File in browser memory. Render row values as text.
// Only enable confirmation when result.success && result.preview.canConfirm.
// At confirmation, create new FormData and include the original File and token.
```

Example successful preview (the token below is a placeholder):

```json
{
  "success": true,
  "preview": {
    "totalRows": 1,
    "readyCount": 1,
    "duplicateCount": 0,
    "invalidCount": 0,
    "rows": [{ "rowNumber": 2, "schoolYear": "2026-2027", "strand": "Example Strand", "section": "Example Section", "classification": "ready", "message": "Ready to import." }],
    "canConfirm": true,
    "confirmationToken": "<opaque signed preview token>"
  }
}
```

Rows use `ready`, `duplicate`, or `invalid`. Duplicate messages distinguish existing active, existing inactive and earlier valid within-file occurrences. Invalid rows retain bounded plain text where available; unsupported values are `null`. `totalRows` excludes wholly blank rows and includes duplicate and invalid rows. Spreadsheet row numbers preserve blank gaps. Empty, duplicate-only or invalid previews succeed as previews but return `canConfirm: false` and `confirmationToken: null`. Structural/file errors return a failure instead of a row preview.

Example confirmation:

```json
{ "success": true, "kind": "imported", "totalRows": 3, "insertedCount": 1, "duplicateCount": 2, "message": "1 academic section(s) imported. Refresh the directory." }
```

If all candidates have become duplicates: `success: true`, `kind: "no-new-sections"`, `insertedCount: 0`, and `duplicateCount: totalRows`. No successful-creation audit is produced.

Failures always have `{ success: false, kind, message }`:

| Kind | Client expectation |
| --- | --- |
| `denied` | Active Admin authority is absent or changed. Stop the import. |
| `invalid` | Show the bounded message; fix the workbook and preview again. |
| `fresh-preview-required` | Content changed, token missing/tampered/expired, or another Admin's token. Clear the token and preview again. |
| `unavailable` | Preview/download could not finish; no import write was attempted. |
| `uncertain` | A write transaction was attempted, but its outcome could not be confirmed. Refresh the directory and Activity Log and verify before any manual retry. Never automatically resubmit. |

The integrated `components/dashboard/academic-section-bulk-import.tsx` is opened by `AdminAcademicSections` within User Management's Academic Sections view. It keeps the File in browser memory, clears stale previews on file changes, disables repeated submissions while pending, and provides select/preview/confirmation/result stages inside the existing `ResearchDialog`. Its `onRefresh` uses the parent's existing `router.refresh()` path after success; selected file/preview state is cleared. Rejected confirmation/transport promises enter the uncertain-result flow with manual refresh/verification and no automatic resubmission. No automatic route revalidation is performed by the server actions. Presentation, mobile preview rows, scrolling and close-button styling are confined to `components/dashboard/academic-section-bulk-import.module.css`.

## Identity, authorization and validation

Preview signs SHA-256 of the exact uploaded bytes with the existing server-only `JWT_SECRET`, HS256, a dedicated audience/type, Admin subject and 15-minute expiry. This is a content-bound preview receipt, not an authentication token or one-time session. Identical bytes can be resubmitted during validity; database uniqueness makes subsequent inserts skip existing records. Any save that changes bytes requires another preview. There is no persistent import-session storage, file storage or filename logging.

Each operation resolves current authentication and Admin role. Preview and confirmation also recheck active authority in the repository transaction; confirmation locks the actor using the existing account-first convention. Preview checks current session again before returning data. The template service checks current session before delivery. Next.js Server Actions retain existing origin protection and the configured 11 MiB transport envelope; the import independently enforces the narrower 1 MiB file limit before parsing and checks actual byte length.

Exactly one visible `Academic Sections` worksheet, exact ordered headers `School Year`, `Strand`, `Section`, and no additional nonempty columns. Plain strings only; numeric/date/boolean/error/formula/cached-formula/rich/object values are invalid. Existing Zod normalization/length/consecutive-year rules are reused. Every invalid data row blocks the entire confirmation. Blank rows are ignored.

The ZIP/XML guard runs before ExcelJS load: at most 32 package entries; 2 MiB per expanded entry and 4 MiB total; actual bounded inflation and CRC; 30,000 opening XML elements, nesting depth 32, 1,000 physical rows/maximum row number, 16 physical columns, 3,000 cells, 3,000 shared-string items and 16,384 characters per XML text node. Logical nonblank data rows are limited to 200. Duplicate or inconsistent row/cell references are rejected. UTF-8 XML only. Rejected features include encryption, ZIP64, ZIP comments/data descriptors, unsupported extra fields, ambiguous paths/entries, macros, external relationships, named ranges, merged cells, hyperlinks, worksheet extensions, validation ranges and conditional formatting. No formulas execute and no external resources are retrieved. Complex or differently packaged XLSX files may still be rejected; accepted local Excel compatibility is bounded by the supported representations below.

### Excel compatibility and error feedback (G.6C.2A)

Actual populated Excel-saved workbooks reproduced a ZIP-envelope rejection before headers: DEFLATE flags `0x0006` were rejected by the original `0`/`0x0800` flag allowlist, and local `0xA220` growth-hint padding was rejected by the zero-extra-field condition. The narrow correction accepts DEFLATE compression-hint bits 1/2 and the existing UTF-8 bit (mask `0x0806`); stored entries retain only the UTF-8 flag allowance. Local growth-hint padding requires its field length, `0xA028` signature and null padding to validate. Other ZIP semantics and all expansion/integrity/content checks remain guarded. The original uploaded bytes still determine the signed preview identity; correcting/saving a workbook requires a fresh preview/token.

Read-only offline execution of `Academic_Sections_Owner_Acceptance_Template_Based.xlsx` reached preview with 4 ready, 1 duplicate and 0 invalid; the separate `Academic_Sections_Owner_Acceptance.xlsx` reached preview with 3 ready, 1 duplicate and 1 invalid school year, preventing confirmation. Those preview counts used mocked authentication/repository matching, not a database import. The exact pre-edit populated snapshot was unavailable. Regression fixtures are synthetic; owner workbooks were not added to Git. The later four-insert/one-skip functional result is owner-reported, not inferred from the offline preview.

User-safe messages now distinguish malformed/unsupported XLSX, unsupported archive/encryption features, wrong worksheet name/count, wrong headers, extra nonempty columns, unsupported content and resource limits. Action result shapes and failure `kind` values are unchanged.

The XML guard uses `saxes`, already installed as an ExcelJS dependency. The ZIP envelope uses Node's bounded `inflateRawSync`; JSZip remains inside ExcelJS and only sees preflighted bytes. Tests use the existing transitive JSZip to build hostile fixtures. No package or lockfile changes.

## Persistence and Activity Log

Duplicate matching and within-file keys use PostgreSQL `lower()` with the same school-year/strand/section semantics as the existing uniqueness index. No whole-directory load is required. First valid occurrences are retained, inputs sorted for insertion, current duplicates checked inside the write transaction, and `ON CONFLICT DO NOTHING RETURNING id` handles concurrent duplicate creation. Existing active and inactive sections are untouched. Inserted rows are active with existing schema defaults.

One existing `Academic Section Created` event per actual inserted ID uses the existing bounded description `Academic section <id>; created.` and responsible Admin ID. Records and audits share one transaction; unexpected audit failures propagate for rollback. No import summary event/history table is added. Existing Activity Log category (`users`), description projection, filtering and XLSX/PDF export support this event already. No workbook labels, bytes, paths, filenames or validation payloads enter audits.

## Implementation files and verification

Modified incoming file: `lib/repositories/academic-section.repository.ts` (add import-specific functions; existing manual methods retained).

Created files:

- `lib/academic-section-import/types.ts`
- `lib/academic-section-import/workbook.ts`
- `lib/services/academic-section-import.service.ts`
- `lib/actions/academic-section-import.actions.ts`
- `app/api/admin/academic-sections/template/route.ts`
- `tests/wp4g-academic-import.unit.cjs`
- `docs/WP4_G6A_BULK_IMPORT_BACKEND_HANDOFF.md`

Completed frontend integration adds `components/dashboard/academic-section-bulk-import.tsx` and its CSS module and connects them through `components/dashboard/admin-academic-sections.tsx`. This list records feature files, not a staging instruction; the exact proposed checkpoint inventory is in the consolidated closure.

Offline test command: `node --import tsx --test --test-concurrency=1 tests/wp4g-academic-import.unit.cjs`. Scripted Drizzle responses and a mocked transaction wrapper verify generated queries, validation/control flow, actual-returned-count handling, audit participation and error propagation. They do **not** establish PostgreSQL runtime rollback, transaction commit acknowledgement, collation behavior or concurrency.

Initial G.6A verification passed 22/22 focused tests, targeted ESLint, a fresh TypeScript check and preservation/whitespace checks. After the Excel compatibility/error correction, the expanded suite passed **26/26**, with targeted ESLint, one fresh TypeScript check and scoped whitespace/preservation checks also PASS. These are reused recorded results; none was rerun during documentation reconciliation.

### G.7 real PostgreSQL verification — PASS

Ignored evidence: `test-results/wp4g7/results.json`, `test-results/wp4g7/cleanup.json`, `test-results/wp4g7/target.json` and `test-results/wp4g7/migration-ledger.json`. Real import/manual services, real JWT/session resolution and receipt-guarded PostgreSQL transactions used the existing disposable cluster at `127.0.0.1:55439`, cluster ID `7706835794155776020`, and fresh database `wp4g7_efab290baa2442c69eaf261fe64606e8` (OID `35424`). All 30 existing migrations through 0029 were replayed there. Only the request-cookie adapter and test-process transaction hold were synthetic; results were not SQL mocks.

- G.7-01: a disposable-only audit trigger failed after two section inserts and one earlier creation audit existed inside the transaction. **Zero new sections and zero corresponding creation audits persisted**; original table counts/digests matched.
- G.7-02: genuinely overlapping confirmations returned 2 inserted/3 duplicates and 0 inserted/5 duplicates. Exactly **two new sections and two creation audits** persisted, with existing active/inactive sections unchanged.
- G.7-03: both manual-first and import-first commit orderings persisted exactly **one section and one attributable creation audit** each. Import counts were respectively 0 inserted/1 duplicate and 1 inserted/0 duplicates; the losing manual request returned the existing safe failure contract.
- All races had observed PostgreSQL `transactionid` lock waits on competing academic-section inserts. No source defect was found. Cleanup closed owned clients, dropped only the created database, preserved pre-existing databases/roles/memberships and restored the cluster to stopped. The regular development database on port 5432 was not connected to or modified during G.7.

Local owner-reported visual/functional acceptance and the runtime scope above are complete. Hosted migration/grants/least-privilege compatibility, protected deployment/transport, hosted editor/upload execution, physical-device/PWA and screen-reader verification remain separate **NOT TESTED / NOT VERIFIED** gates; the disposable role does not establish runtime least privilege. No hosted or Production readiness is implied. This documentation checkpoint runs no database operation or regression suite and grants no staging/commit/publication authority. WP4-H and broader documentation reconciliation remain separately scoped.
