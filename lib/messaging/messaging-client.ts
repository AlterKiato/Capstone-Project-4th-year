import type { GroupMessage, MessageConversation, MessageConversationSummary, MessageRecent, MessageHistory, MessageUpdates, MessagingResult, MessageUnreadSummary, MessageReadAcknowledgment } from "@/types/group-message";
import type { MessageHistoryCursor, MessageUpdatesCursor } from "@/lib/validations/group-message";
import { sendGroupMessageSchema } from "@/lib/validations/group-message";

export type MessagingActions = {
    unread?(input: Record<string, never>): Promise<MessagingResult<MessageUnreadSummary>>;
    acknowledge?(input: { groupId: number; messageId: number }): Promise<MessagingResult<MessageReadAcknowledgment>>;
    list(input: { limit?: number; offset?: number }): Promise<MessagingResult<{ conversations: MessageConversationSummary[]; nextOffset: number | null }>>;
    details(input: { groupId: number }): Promise<MessagingResult<MessageConversation>>;
    recent(input: { groupId: number }): Promise<MessagingResult<MessageRecent>>;
    older(input: { groupId: number; before: MessageHistoryCursor }): Promise<MessagingResult<MessageHistory>>;
    updates(input: { groupId: number; cursor: MessageUpdatesCursor }): Promise<MessagingResult<MessageUpdates>>;
    send(input: { groupId: number; requestId: string; content: string }): Promise<MessagingResult<GroupMessage>>;
};
type Environment = { now(): number; schedule(work: () => void, delay: number): ReturnType<typeof setTimeout>; cancel(timer: ReturnType<typeof setTimeout>): void; requestId(): string };
export type MessagingView = {
    unread: MessageUnreadSummary | null; ackBoundary: number | null;
    conversations: MessageConversationSummary[]; nextOffset: number | null; selected: number | null;
    conversation: MessageConversation | null; messages: GroupMessage[]; phase: "idle" | "loading" | "ready" | "error" | "denied";
    loadingOlder: boolean; hasOlder: boolean; sending: boolean; draft: string; uncertain: boolean; notice: string; listError: string;
};
const initial = (): MessagingView => ({ unread: null, ackBoundary: null, conversations: [], nextOffset: null, selected: null, conversation: null, messages: [], phase: "idle",
    loadingOlder: false, hasOlder: false, sending: false, draft: "", uncertain: false, notice: "", listError: "" });

export function mergeMessages(previous: GroupMessage[], incoming: GroupMessage[]) {
    return [...new Map([...previous, ...incoming].map(message => [message.id, message])).values()]
        .sort((a, b) => a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id - b.id);
}

/** One account-scoped owner for both UI surfaces. No browser persistence or text logs. */
export class MessagingClient {
    private view = initial();
    private halted = false;
    private initialized = false;
    private allowedGroups: Set<number> | null = null;
    private accessRevision = 0;
    private summaryGeneration = 0;
    private summaryReading: Promise<void> | null = null;
    private summaryQueued = false;
    private acknowledging = false;
    private acknowledged = new Map<number, number>();
    private listeners = new Set<() => void>();
    private active = false;
    private historyVisible = false;
    private visible = true;
    private disposed = false;
    private epoch = 0;
    private timer?: ReturnType<typeof setTimeout>;
    private reading: Promise<void> | null = null;
    private sendBusy = false;
    private refreshQueued = false;
    private lastList = 0;
    private cursor: MessageUpdatesCursor | null = null;
    private before: MessageHistoryCursor | null = null;
    private drafts = new Map<number, string>();
    private uncertain = new Set<number>();
    constructor(readonly userId: number, private expiresAt: number, private actions: MessagingActions, private env: Environment) {}
    subscribe = (notify: () => void) => { this.listeners.add(notify); return () => { this.listeners.delete(notify); }; };
    snapshot = () => this.view;
    mount() { this.disposed = false; this.halted = false; }
    hasDrafts() { return this.sendBusy || [...this.drafts.values()].some(text => text.length > 0); }
    hasPendingSend() { return this.sendBusy; }
    private publish(change: Partial<MessagingView>) { this.view = { ...this.view, ...change }; this.listeners.forEach(notify => notify()); }
    private valid(epoch: number, groupId?: number) {
        return !this.disposed && !this.halted && this.active && this.visible && this.env.now() < this.expiresAt && epoch === this.epoch &&
            (groupId === undefined || groupId === this.view.selected);
    }
    setActivity(active: boolean, historyVisible: boolean, visible: boolean) {
        if (this.disposed || this.halted) return;
        const changed = !this.initialized || active !== this.active || visible !== this.visible || historyVisible !== this.historyVisible;
        this.initialized = true; this.active = active; this.visible = visible; this.historyVisible = historyVisible;
        if (!changed) return;
        this.epoch++; this.stopTimer(); this.lastList = 0;
        if (active && visible) { this.publish({ phase: "loading", ...(this.view.uncertain ? { notice: "Delivery unconfirmed. Check the history before sending again." } : {}) }); void this.refresh(); }
        else if (visible && this.actions.unread) void this.refresh();
    }
    select(groupId: number | null) {
        if (this.disposed || groupId === this.view.selected) return;
        this.epoch++; this.cursor = null; this.before = null;
        this.publish({ selected: groupId, ackBoundary: null, conversation: null, messages: [], hasOlder: false, draft: groupId ? this.drafts.get(groupId) ?? "" : "",
            uncertain: groupId ? this.uncertain.has(groupId) : false, notice: groupId && this.uncertain.has(groupId) ? "Delivery unconfirmed. Check the history before sending again." : "", phase: "loading" });
        this.stopTimer(); void this.refresh();
    }
    draft(text: string) {
        if (this.view.selected === null || this.disposed) return;
        this.drafts.set(this.view.selected, text); this.publish({ draft: text });
    }
    acknowledgeUncertain() {
        if (this.view.selected === null) return;
        this.uncertain.delete(this.view.selected); this.publish({ uncertain: false, notice: "Check the history before deliberately sending again." });
    }
    retry() { if (this.active && !this.disposed) { this.publish({ phase: "loading" }); void this.refresh(); } }
    private stopTimer() { if (this.timer) this.env.cancel(this.timer); this.timer = undefined; }
    private schedule() {
        this.stopTimer();
        if (this.visible && !this.disposed && !this.halted && (this.active || this.actions.unread))
            this.timer = this.env.schedule(() => { void this.refresh(); }, this.active ? 5000 : 15000);
    }
    private unavailable(denied: boolean) {
        this.publish({ ackBoundary: null, ...(denied ? { messages: [] } : {}), conversation: null, phase: denied ? "denied" : "error", notice: denied ? "Conversation unavailable." : "Reconnecting…" });
        if (denied) {
            // The response deliberately does not distinguish membership revocation
            // from an invalid account/session. Hide every old preview until a new
            // authorized list succeeds; never retain other groups as a fallback.
            this.drafts.clear(); this.uncertain.clear(); this.lastList = 0;
            this.summaryGeneration++; this.acknowledged.clear(); this.publish({ unread: null });
            this.epoch++; this.cursor = null; this.before = null;
            this.publish({ draft: "", uncertain: false, hasOlder: false, conversations: [] });
        }
    }
    private async list(epoch: number, offset = 0) {
        const accessRevision = this.accessRevision;
        const result = await this.actions.list({ limit: 30, offset });
        if (!this.valid(epoch)) return false;
        if (!result.success) {
            if (result.kind === "denied") this.clear();
            else this.publish({ listError: "Conversations could not be loaded.", phase: "error", conversation: null });
            return false;
        }
        const conversations = offset ? [...new Map([...this.view.conversations, ...result.data.conversations].map(row => [row.groupId, row])).values()] : result.data.conversations;
        this.publish({ conversations: this.allowedGroups && accessRevision !== this.accessRevision ? conversations.filter(g => this.allowedGroups!.has(g.groupId)) : conversations, nextOffset: result.data.nextOffset, listError: "" }); this.lastList = this.env.now();
        return true;
    }
    async refresh() {
        if (this.disposed || this.halted || !this.visible || (!this.active && !this.actions.unread)) return;
        if (this.env.now() >= this.expiresAt) { this.clear(); return; }
        if (this.reading || this.sendBusy) { this.refreshQueued = true; return; }
        const epoch = this.epoch;
        this.reading = (async () => {
            try {
                if (!this.active) return;
                this.publish({ ackBoundary: null });
                if ((!this.lastList || this.env.now() - this.lastList >= 30000) && !await this.list(epoch)) return;
                if (!this.valid(epoch)) return;
                if (this.view.phase === "denied") return;
                if (!this.historyVisible) { this.publish({ phase: "ready" }); return; }
                if (this.view.selected === null && this.view.conversations.length) {
                    const groupId = this.view.conversations[0].groupId;
                    this.publish({ selected: groupId, draft: this.drafts.get(groupId) ?? "", uncertain: this.uncertain.has(groupId) });
                }
                const groupId = this.view.selected;
                if (groupId === null) { this.publish({ phase: "ready" }); return; }
                if (!this.cursor) {
                    const result = await this.actions.recent({ groupId });
                    if (!this.valid(epoch, groupId)) return;
                    if (!result.success) { this.unavailable(result.kind === "denied"); return; }
                    this.cursor = result.data.updatesCursor; this.before = result.data.olderCursor;
                    this.publish({ messages: result.data.messages, conversation: result.data.conversation, hasOlder: result.data.hasOlder, phase: "ready" });
                } else {
                    let more = true;
                    while (more && this.valid(epoch, groupId)) {
                        const result = await this.actions.updates({ groupId, cursor: this.cursor });
                        if (!this.valid(epoch, groupId)) return;
                        if (!result.success) { this.unavailable(result.kind === "denied"); return; }
                        this.cursor = result.data.cursor; more = result.data.hasMore;
                        this.publish({ messages: mergeMessages(this.view.messages, result.data.messages), conversation: result.data.conversation, phase: "ready" });
                    }
                }
                if (this.valid(epoch, groupId)) this.publish({ ackBoundary: this.view.messages.reduce((max, m) => m.id <= (this.cursor?.afterId ?? 0) ? Math.max(max, m.id) : max, 0) });
                if (this.view.phase === "ready" && !this.view.uncertain) this.publish({ notice: "" });
            } catch { if (this.valid(epoch)) this.unavailable(false); }
        })();
        try { await this.reading; } finally {
            this.reading = null;
            if (this.visible && !this.disposed && !this.halted) await this.refreshUnread();
            if (this.refreshQueued) { this.refreshQueued = false; void this.refresh(); }
            else this.schedule();
        }
    }
    async loadOlder() {
        const groupId = this.view.selected, before = this.before, epoch = this.epoch;
        if (groupId === null || !before || this.reading || this.sendBusy || !this.valid(epoch, groupId)) return;
        this.publish({ loadingOlder: true }); this.stopTimer();
        this.reading = (async () => {
            try {
                const result = await this.actions.older({ groupId, before });
                if (!this.valid(epoch, groupId)) return;
                if (!result.success) { if (result.kind === "denied") this.unavailable(true); else this.publish({ notice: "Earlier messages could not be loaded." }); return; }
                this.before = result.data.olderCursor;
                this.publish({ messages: mergeMessages(this.view.messages, result.data.messages), hasOlder: result.data.hasOlder, conversation: result.data.conversation });
            } catch { if (this.valid(epoch, groupId)) this.publish({ notice: "Earlier messages could not be loaded." }); }
        })();
        try { await this.reading; } finally { this.reading = null; this.publish({ loadingOlder: false }); void this.refresh(); }
    }
    async moreConversations() {
        const offset = this.view.nextOffset, epoch = this.epoch;
        if (offset === null || this.reading || this.sendBusy || !this.valid(epoch)) return;
        this.reading = this.list(epoch, offset).then(() => {});
        try { await this.reading; } catch { if (this.valid(epoch)) this.publish({ listError: "Conversations could not be loaded." }); }
        finally { this.reading = null; if (this.refreshQueued) { this.refreshQueued = false; void this.refresh(); } else this.schedule(); }
    }
    async send() {
        const groupId = this.view.selected, content = this.view.draft, epoch = this.epoch;
        if (groupId === null || this.sendBusy || this.view.uncertain || !this.view.conversation?.canSend || !this.valid(epoch, groupId)) return;
        let requestId: string;
        try { requestId = this.env.requestId(); } catch { this.publish({ notice: "Sending is unavailable in this browser connection." }); return; }
        const input = { groupId, content, requestId };
        if (!sendGroupMessageSchema.safeParse(input).success) { this.publish({ notice: "Enter 1 to 2,000 nonblank characters." }); return; }
        this.sendBusy = true; this.stopTimer(); this.publish({ sending: true, notice: "" });
        try {
            if (this.reading) await this.reading;
            if (!this.valid(epoch, groupId)) return;
            // Mark the attempt uncertain before awaiting transport; a close/switch
            // must never convert a lost acknowledgement into permission to resend.
            this.uncertain.add(groupId);
            const result = await this.actions.send(input);
            if (!this.valid(epoch, groupId)) return;
            if (result.success) {
                this.uncertain.delete(groupId);
                if (this.drafts.get(groupId) === content) this.drafts.delete(groupId);
                this.publish({ messages: mergeMessages(this.view.messages, [result.data]), draft: this.drafts.get(groupId) ?? "", uncertain: false, notice: "" });
            } else if (["unconfirmed", "duplicate"].includes(result.kind)) {
                this.publish({ uncertain: true, notice: "Delivery unconfirmed. Check the history before sending again." });
            } else {
                this.uncertain.delete(groupId);
                this.publish({ notice: result.kind === "limited" ? "Sending limit reached. Try again later." : "Message not sent.", uncertain: false });
                if (result.kind === "denied") this.publish({ conversation: this.view.conversation ? { ...this.view.conversation, canSend: false } : null });
            }
        } catch {
            if (this.valid(epoch, groupId)) { this.uncertain.add(groupId); this.publish({ uncertain: true, notice: "Delivery unconfirmed. Check the history before sending again." }); }
        } finally {
            this.sendBusy = false;
            if (!this.disposed) this.publish({ sending: false, uncertain: this.view.selected !== null && this.uncertain.has(this.view.selected) });
            void this.refresh();
        }
    }
    private async refreshUnread() {
        if (!this.actions.unread || !this.visible || this.disposed || this.halted || this.env.now() >= this.expiresAt) return;
        if (this.summaryReading) { this.summaryQueued = true; return this.summaryReading; }
        const generation = this.summaryGeneration, epoch = this.epoch;
        this.summaryReading = (async () => {
            try {
                const result = await this.actions.unread!({});
                if (this.env.now() >= this.expiresAt) { this.clear(); return; }
                if (generation !== this.summaryGeneration || epoch !== this.epoch || !this.visible || this.disposed || this.halted) return;
                if (!result.success) { if (result.kind === "denied") this.clear(); return; }
                const allowed = new Set(result.data.groups.map(g => g.groupId));
                const lostAccess = this.allowedGroups !== null && [...this.allowedGroups].some(id => !allowed.has(id));
                this.allowedGroups = allowed; this.accessRevision++;
                const revoked = this.view.selected !== null && !allowed.has(this.view.selected);
                for (const id of this.drafts.keys()) if (!allowed.has(id)) { this.drafts.delete(id); this.uncertain.delete(id); this.acknowledged.delete(id); }
                for (const id of this.acknowledged.keys()) if (!allowed.has(id)) this.acknowledged.delete(id);
                if (lostAccess || revoked) this.epoch++;
                if (revoked) { this.cursor = null; this.before = null; }
                this.publish({ unread: result.data, ...(lostAccess ? { ackBoundary: null } : {}), conversations: this.view.conversations.filter(g => allowed.has(g.groupId)),
                    ...(revoked ? { selected: null, conversation: null, messages: [], draft: "", uncertain: false, ackBoundary: null, phase: "denied" as const } : {}) });
            } catch { /* Keep the last authorized counts on a transient summary failure. */ }
        })();
        try { await this.summaryReading; } finally {
            this.summaryReading = null;
            if (this.summaryQueued) { this.summaryQueued = false; await this.refreshUnread(); }
        }
    }
    async acknowledgeDisplayed(groupId: number, messageId: number) {
        if (!this.actions.acknowledge || !this.valid(this.epoch, groupId) || !this.historyVisible || this.view.phase !== "ready" ||
            this.view.loadingOlder || this.view.ackBoundary !== messageId || this.acknowledging || (this.acknowledged.get(groupId) ?? -1) >= messageId) return;
        const epoch = this.epoch;
        this.acknowledging = true; this.summaryGeneration++;
        try {
            const result = await this.actions.acknowledge({ groupId, messageId });
            if (this.disposed || this.halted || this.env.now() >= this.expiresAt) return;
            this.summaryGeneration++;
            if (result.success && this.allowedGroups?.has(groupId) !== false) this.acknowledged.set(groupId, Math.max(messageId, result.data.lastReadMessageId));
            else if (!result.success && result.kind === "denied" && this.valid(epoch, groupId)) this.unavailable(true);
            // Never clear counts optimistically; reconcile only from a new server summary.
            await this.refreshUnread();
        } catch { /* Idempotent retry is allowed after the next visible history refresh. */ }
        finally { this.acknowledging = false; }
    }
    clear() {
        this.halted = true; this.allowedGroups = null; this.summaryGeneration++; this.summaryQueued = false; this.acknowledged.clear();
        this.active = false; this.epoch++; this.stopTimer(); this.cursor = null; this.before = null; this.drafts.clear(); this.uncertain.clear();
        this.view = { ...initial(), phase: "denied", notice: "Conversation unavailable." }; this.listeners.forEach(notify => notify());
    }
    dispose() { this.disposed = true; this.active = false; this.clear(); }
}

let currentClient: MessagingClient | null = null;
export function ownMessagingClient(client: MessagingClient) { currentClient = client; return () => { if (currentClient === client) currentClient = null; }; }
export function clearMessagingSession() { currentClient?.dispose(); }
export function messagingNavigationState() { return { pending: currentClient?.hasPendingSend() ?? false, dirty: currentClient?.hasDrafts() ?? false }; }
