import { z } from "zod";
import { ROLE_NAMES } from "@/lib/auth/roles";

export const ACTIVITY_PAGE_SIZE = 20;
export const ACTIVITY_MAX_PAGE = 1000;
export const ACTIVITY_HISTORY_PATH = "/dashboard/admin/activity-logs";
export const ACTIVITY_CATEGORIES = [
    { value: "all", label: "All categories" },
    { value: "users", label: "User Management" },
    { value: "groups", label: "Research Groups" },
    { value: "submissions", label: "Research Submissions" },
    { value: "repository", label: "Repository" },
    { value: "reviews", label: "Adviser Reviews" },
    { value: "progress", label: "Research Progress" },
    { value: "evaluation", label: "Evaluation Criteria" },
    { value: "other", label: "Other" },
] as const;
export const ACTIVITY_ACTIONS = {
    users: ["User Activated", "User Deactivated", "User Role Changed", "Main Adviser Designated", "Research Adviser Designated", "Research Adviser Designation Removed", "User Account Created",
        "Google Account Linked", "Google Account Unlinked", "Google Sign-In",
        "Institutional Affiliation Confirmed", "Institutional Confirmation Revoked", "Activity Log Export Generated",
        "Academic Section Created", "Academic Section Labels Corrected", "Academic Section Correction Evidence",
        "Academic Section Deactivated", "Academic Section Reactivated", "Student Academic Affiliation Changed"],
    groups: ["Research Group Details Updated", "Research Group Created", "Research Group Activated", "Research Group Archived", "Research Group Member Added", "Research Group Member Removed", "Research Group Adviser Assigned", "Research Group Adviser Assignment Closed",
        "Research Group Leader Appointed", "Research Group Leader Replaced", "Research Group Leader Revoked",
        "Research Group Permission Granted", "Research Group Permission Revoked", "Research Group Permissions Managed"],
    submissions: ["Research Submission Created"],
    repository: ["Research Repository Published", "Research Repository Unpublished"],
    reviews: ["Research Submission Approved", "Research Submission Revision Required", "Co-Adviser Review Delegated", "Co-Adviser Assignment Closed", "Co-Adviser Recommendation Completed"],
    progress: ["Research Milestone Created", "Research Milestone Edited", "Research Milestone Evidence Linked", "Research Milestone Verified", "Revision Action Taken Saved"],
    evaluation: ["Evaluation Template Created", "Evaluation Template Updated", "Evaluation Template Duplicated", "Evaluation Template Archived", "Evaluation Template Assigned", "Evaluation Template Cleared"],
} satisfies Record<string, string[]>;
export const KNOWN_ACTIVITY_ACTIONS = Object.values(ACTIVITY_ACTIONS).flat();
export type ActivityCategory = typeof ACTIVITY_CATEGORIES[number]["value"];
export function activityCategory(action: string): Exclude<ActivityCategory, "all"> {
    return (Object.keys(ACTIVITY_ACTIONS) as (keyof typeof ACTIVITY_ACTIONS)[])
        .find(category => ACTIVITY_ACTIONS[category].includes(action)) ?? "other";
}

const controls = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;
const sensitive = /(?:password|passcode|otp|token|jwt|cookie|secret|authorization|api[ _-]?key)\s*[:=]|\bbearer\s|(?:https?|postgres(?:ql)?):\/\/|-----BEGIN|\b(?:gsk_|sk_live_|sb_secret_|ghp_)[\w-]+|\beyJ[\w-]+\.[\w-]+\.[\w-]+|[A-Za-z0-9_-]{32,}/i;
export function safeActivityLabel(value: unknown, maximum: number): string | null {
    if (typeof value !== "string" || controls.test(value) || sensitive.test(value) || !/\p{L}/u.test(value)) return null;
    return value.trim().slice(0, maximum) || null;
}

export const adminActivityQuerySchema = z.strictObject({
    page: z.string().regex(/^[1-9][0-9]{0,3}$/).transform(Number).pipe(z.number().max(ACTIVITY_MAX_PAGE)).default(1),
    q: z.string().max(100).refine(value => !controls.test(value) && !sensitive.test(value)).trim().default(""),
    category: z.enum(["all", "users", "groups", "submissions", "repository", "reviews", "progress", "evaluation", "other"]).default("all"),
});
export type AdminActivityQuery = z.infer<typeof adminActivityQuerySchema>;
export const ACTIVITY_EXPORT_LIMITS = { pdf: 500, xlsx: 5000 } as const;
export const adminActivityExportSchema = adminActivityQuerySchema.omit({ page: true }).extend({ format: z.enum(["pdf", "xlsx"]) });
export const DEFAULT_ACTIVITY_QUERY: AdminActivityQuery = { page: 1, q: "", category: "all" };
export function activityHistoryHref(query: AdminActivityQuery, page = 1) {
    const parameters = new URLSearchParams({ page: String(page) });
    if (query.q) parameters.set("q", query.q);
    if (query.category !== "all") parameters.set("category", query.category);
    return `${ACTIVITY_HISTORY_PATH}?${parameters}`;
}

// Only reviewed, anchored metadata formats may leave the database as descriptions.
// Free-form historical names, comments and unknown event payloads are deliberately withheld.
export const ACTIVITY_DESCRIPTION_RULES = [
    { actions: ["Research Group Details Updated"], pattern: "^Group [0-9]+; display name updated[.]$" },
    { actions: ["Research Adviser Designated"], pattern: "^Position [12]; designation [0-9]+; Adviser [0-9]+[.]$" },
    { actions: ["Research Adviser Designation Removed"], pattern: "^Designation [0-9]+; Adviser [0-9]+; closed [0-9]+ group assignments[.]$" },
    { actions: ["Research Group Adviser Assigned"], pattern: "^Group [0-9]+; designation ([0-9]+|direct) -> ([0-9]+|direct)[.]$" },
    { actions: ["Research Group Adviser Assignment Closed"], pattern: "^Group [0-9]+; assignment [0-9]+; designation-revoked[.]$" },
    { actions: ["Final Research Clearance Granted"], pattern: "^Clearance [0-9]+; project [0-9]+; submission [0-9]+; academic result [0-9]+[.]$" },
    { actions: ["Academic Evaluation Result Recorded"], pattern: "^Academic result [0-9]+; project [0-9]+; version [0-9]+; kind (initial|score_completion|reassessment|subsequent_defense)[.]$" },
    { actions: ["Announcement Published", "Announcement Edited", "Announcement Archived"], pattern: "^Announcement [0-9]+; (published|edited|archived)[.]$" },
    { actions: ["Academic Section Created"], pattern: "^Academic section [0-9]+; created[.]$" },
    { actions: ["Academic Section Labels Corrected"], pattern: "^Academic section [0-9]+; labels corrected[.]$" },
    { actions: ["Academic Section Deactivated", "Academic Section Reactivated"], pattern: "^Academic section [0-9]+; active (true|false) -> (true|false)[.]$" },
    { actions: ["Student Academic Affiliation Changed"], pattern: "^Student [0-9]+; academic section (none|[0-9]+) -> (none|[0-9]+); source (self|admin|role-change)[.]$" },
    { actions: ["Activity Log Export Generated"], pattern: "^Activity log export generated; format (pdf|xlsx); records [0-9]+; category (all|users|groups|submissions|repository|reviews|progress|evaluation|other)[.]$" },
    { actions: ["Institutional Affiliation Confirmed", "Institutional Confirmation Revoked"], pattern: "^Student [0-9]+; institutional confirmation (confirmed|revoked)[.]$" },
    { actions: ["Google Account Linked"], pattern: "^User [0-9]+; Google linked[.]$" },
    { actions: ["Google Account Unlinked"], pattern: "^User [0-9]+; Google unlinked[.]$" },
    { actions: ["Google Sign-In"], pattern: "^User [0-9]+; Google sign-in[.]$" },
    { actions: ["Research Group Leader Appointed", "Research Group Leader Revoked"], pattern: "^Group [0-9]+; leader member [0-9]+; user [0-9]+[.]$" },
    { actions: ["Research Group Leader Replaced"], pattern: "^Group [0-9]+; previous leader member [0-9]+; leader member [0-9]+; user [0-9]+[.]$" },
    { actions: ["Research Group Permission Granted", "Research Group Permission Revoked"], pattern: "^Group [0-9]+; member [0-9]+; user [0-9]+; permission can_(manage_tasks|submit_pdfs|send_messages)[.]$" },
    { actions: ["Research Group Permissions Managed"], pattern: "^Group [0-9]+; leader member [0-9]+; mode leader_managed[.]$" },
    { actions: ["Research Submission Created"], pattern: "^Paper [0-9]+; submission [0-9]+; version v[1-9][0-9]*[.]$" },
    { actions: ["Research Repository Published", "Research Repository Unpublished"], pattern: "^Paper [0-9]+; repository [0-9]+[.]$" },
    { actions: ["Research Group Member Added", "Research Group Member Removed"], pattern: "^Group [0-9]+; member [0-9]+; user [0-9]+[.]$" },
    { actions: ["User Account Created"], pattern: "^User [0-9]+; role [1-4][.]$" },
    { actions: ["User Role Changed"], pattern: "^User [0-9]+; role set to [1-4][.]$" },
    { actions: ["User Activated"], pattern: "^User [0-9]+; active set to true[.]$" },
    { actions: ["User Deactivated"], pattern: "^User [0-9]+; active set to false[.]$" },
    { actions: ["Main Adviser Designated"], pattern: "^Main Adviser changed from user (unconfigured|[0-9]+) to user [0-9]+; designation revision [0-9]+ -> [0-9]+[.]$" },
    { actions: ["Research Submission Approved", "Research Submission Revision Required"], pattern: "^Submission v[0-9]+ for research paper [0-9]+ was (approved|marked for revision)[.]$" },
    { actions: ["Co-Adviser Review Delegated"], pattern: "^Assignment [0-9]+; submission [0-9]+; Co-Adviser [0-9]+[.]$" },
    { actions: ["Co-Adviser Recommendation Completed"], pattern: "^Assignment [0-9]+; submission [0-9]+[.]$" },
    { actions: ["Co-Adviser Assignment Closed"], pattern: "^Assignment [0-9]+; submission [0-9]+; (main-cancelled|official-decision)[.]$" },
    { actions: ["Evaluation Template Created", "Evaluation Template Updated", "Evaluation Template Duplicated", "Evaluation Template Archived"], pattern: "^Evaluation template [0-9]+; revision [0-9]+; [0-9]+ criteria; [0-9]+ rating levels[.]$" },
    { actions: ["Evaluation Template Assigned", "Evaluation Template Cleared"], pattern: "^Submission [0-9]+; assignment revision [0-9]+[.]$" },
    { actions: ["Revision Action Taken Saved"], pattern: "^Paper [0-9]+; feedback [0-9]+; correction [0-9]+; response revision [0-9]+ -> [0-9]+; (Addressed|Pending)[.]$" },
];
export function safeActivityDescription(action: string, description: unknown): string | null {
    if (typeof description !== "string" || description.length > 400 || controls.test(description)) return null;
    return ACTIVITY_DESCRIPTION_RULES.some(rule => rule.actions.includes(action) && new RegExp(rule.pattern).test(description)) ? description : null;
}

// Presentation only: validate the stored metadata before interpreting any identifiers.
export function formatActivityDescription(action: string, description: unknown): string | null {
    const safe = safeActivityDescription(action, description);
    if (safe === null) return null;
    const ids = safe.match(/[0-9]+/g) ?? [];
    switch (action) {
        case "Research Group Leader Appointed":
            return `User #${ids[2]} was appointed leader of research group #${ids[0]} (membership #${ids[1]}).`;
        case "Research Group Leader Replaced":
            return `User #${ids[3]} became leader of research group #${ids[0]} (membership #${ids[2]}, replacing membership #${ids[1]}).`;
        case "Research Group Leader Revoked":
            return `User #${ids[2]} ceased to be leader of research group #${ids[0]} (membership #${ids[1]}).`;
        case "Research Group Permission Granted":
        case "Research Group Permission Revoked": {
            const permission = safe.endsWith("can_manage_tasks.") ? "manage tasks" : safe.endsWith("can_submit_pdfs.") ? "submit PDFs" : "send messages";
            return `Permission to ${permission} was ${action.endsWith("Granted") ? "granted to" : "revoked from"} user #${ids[2]} in research group #${ids[0]} (membership #${ids[1]}).`;
        }
        case "Research Group Permissions Managed":
            return `Research group #${ids[0]} switched from Legacy to Leader-managed mode (leader membership #${ids[1]}).`;
        case "Research Submission Created":
            return `Version ${ids[2]} of research paper #${ids[0]} was submitted (submission #${ids[1]}).`;
        case "Research Repository Published":
            return `Research paper #${ids[0]} was published in the repository (entry #${ids[1]}).`;
        case "Research Repository Unpublished":
            return `Research paper #${ids[0]} was unpublished from the repository (entry #${ids[1]}).`;
        case "Research Group Member Added":
            return `User #${ids[2]} was added to research group #${ids[0]} (membership #${ids[1]}).`;
        case "Research Group Member Removed":
            return `User #${ids[2]} was removed from research group #${ids[0]} (membership #${ids[1]}).`;
        case "User Account Created":
            return `User account #${ids[0]} was created with the ${ROLE_NAMES[Number(ids[1])]} role (role ID ${ids[1]}).`;
        case "User Role Changed":
            return `User account #${ids[0]} was assigned the ${ROLE_NAMES[Number(ids[1])]} role (role ID ${ids[1]}).`;
        case "User Activated":
            return `User account #${ids[0]} was activated.`;
        case "User Deactivated":
            return `User account #${ids[0]} was deactivated.`;
        default:
            return safe;
    }
}

export type AdminActivityRecord = {
    id: number; actorId: number; actorName: string | null; action: string;
    category: Exclude<ActivityCategory, "all">; description: string | null; recordedAt: string;
};
export type AdminActivityResult =
    { success: true; query: AdminActivityQuery; records: AdminActivityRecord[]; total: number; hasPrevious: boolean; hasNext: boolean }
    | { success: false; kind: "denied" | "invalid" | "unavailable"; message: string };
