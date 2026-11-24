import { z } from "zod";

const id = z.number().int().positive().max(2147483647);
export const groupLeadershipQuerySchema = z.strictObject({ groupId: id });
export const appointGroupLeaderSchema = z.strictObject({ groupId: id, memberId: id });
export const groupPermissionSchema = z.enum(["can_manage_tasks", "can_submit_pdfs", "can_send_messages"]);
export const delegateGroupPermissionSchema = z.strictObject({ groupId: id, memberId: id, permission: groupPermissionSchema, granted: z.boolean() });
export type GroupPermission = z.infer<typeof groupPermissionSchema>;
export const GROUP_PERMISSION_FIELDS = {
    can_manage_tasks: "canManageTasks", can_submit_pdfs: "canSubmitPdfs", can_send_messages: "canSendMessages",
} as const;

// Enabled after A4's focused isolated PostgreSQL authorization/concurrency checks.
// Creation and conversion share this fail-closed rollout switch.
export const MANAGED_GROUP_ACTIVATION_ENABLED = true;
export const MANAGED_GROUP_CREATION_ENABLED = MANAGED_GROUP_ACTIVATION_ENABLED;
