/**
 * The administrator's actions of `/teamwork`'s task (platform docs/tech/session-team.md, "Administration in
 * /teamwork"): offered only while the session's team reads the member as its administrator, and refused by the server
 * for anyone else. Every change is shown to the member exactly as it will be sent and runs only once they approve it in
 * DSH (src/skill-approval.ts). Left to the console: providers and their keys, member passwords, gateway keys,
 * granting or revoking administration, the team's name and icon, and deleting the team.
 */
import { z } from 'zod';
/** Changes: each approved by the member, as previewed. */
declare const changes: readonly [z.ZodObject<{
    action: z.ZodLiteral<"admin_join_request_decide">;
    requestId: z.ZodString;
    decision: z.ZodEnum<{
        reject: "reject";
        approve: "approve";
    }>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_create">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_revoke">;
    inviteId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_member_remove">;
    userId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_budget_set">;
    scope: z.ZodEnum<{
        team: "team";
        member: "member";
        provider: "provider";
        default_member: "default_member";
    }>;
    subjectId: z.ZodDefault<z.ZodString>;
    period: z.ZodEnum<{
        day: "day";
        month: "month";
    }>;
    timezone: z.ZodString;
    revision: z.ZodNumber;
    enabled: z.ZodBoolean;
    notify: z.ZodEnum<{
        owner: "owner";
        none: "none";
        admins: "admins";
        both: "both";
    }>;
    points: z.ZodNullable<z.ZodUnion<readonly [z.ZodString, z.ZodPipe<z.ZodNumber, z.ZodTransform<string, number>>]>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_model_update">;
    configId: z.ZodString;
    baseVersion: z.ZodNumber;
    name: z.ZodOptional<z.ZodString>;
    contextWindow: z.ZodOptional<z.ZodNumber>;
    maxTokens: z.ZodOptional<z.ZodNumber>;
    vision: z.ZodOptional<z.ZodBoolean>;
    reasoningEfforts: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
        xhigh: "xhigh";
        max: "max";
    }>>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_config_delete">;
    configId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_recommendation_set">;
    configId: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_recommendation_clear">;
    configId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_history_restore">;
    historyId: z.ZodString;
    baseVersion: z.ZodNumber;
    note: z.ZodString;
}, z.core.$strict>];
export declare const adminSchemas: readonly [z.ZodObject<{
    action: z.ZodLiteral<"admin_member_list">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_member_activity">;
    userId: z.ZodString;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_join_request_list">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_list">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_usage_read">;
    since: z.ZodOptional<z.ZodString>;
    until: z.ZodOptional<z.ZodString>;
    userId: z.ZodOptional<z.ZodString>;
    configId: z.ZodOptional<z.ZodString>;
    timezone: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_budget_list">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_model_list">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_catalogue_read">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_history_list">;
    configId: z.ZodOptional<z.ZodString>;
    offset: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_join_request_decide">;
    requestId: z.ZodString;
    decision: z.ZodEnum<{
        reject: "reject";
        approve: "approve";
    }>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_create">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_revoke">;
    inviteId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_member_remove">;
    userId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_budget_set">;
    scope: z.ZodEnum<{
        team: "team";
        member: "member";
        provider: "provider";
        default_member: "default_member";
    }>;
    subjectId: z.ZodDefault<z.ZodString>;
    period: z.ZodEnum<{
        day: "day";
        month: "month";
    }>;
    timezone: z.ZodString;
    revision: z.ZodNumber;
    enabled: z.ZodBoolean;
    notify: z.ZodEnum<{
        owner: "owner";
        none: "none";
        admins: "admins";
        both: "both";
    }>;
    points: z.ZodNullable<z.ZodUnion<readonly [z.ZodString, z.ZodPipe<z.ZodNumber, z.ZodTransform<string, number>>]>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_model_update">;
    configId: z.ZodString;
    baseVersion: z.ZodNumber;
    name: z.ZodOptional<z.ZodString>;
    contextWindow: z.ZodOptional<z.ZodNumber>;
    maxTokens: z.ZodOptional<z.ZodNumber>;
    vision: z.ZodOptional<z.ZodBoolean>;
    reasoningEfforts: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
        xhigh: "xhigh";
        max: "max";
    }>>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_config_delete">;
    configId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_recommendation_set">;
    configId: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_recommendation_clear">;
    configId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_history_restore">;
    historyId: z.ZodString;
    baseVersion: z.ZodNumber;
    note: z.ZodString;
}, z.core.$strict>];
export declare const adminChangeSchemas: readonly [z.ZodObject<{
    action: z.ZodLiteral<"admin_join_request_decide">;
    requestId: z.ZodString;
    decision: z.ZodEnum<{
        reject: "reject";
        approve: "approve";
    }>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_create">;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_invite_revoke">;
    inviteId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_member_remove">;
    userId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_budget_set">;
    scope: z.ZodEnum<{
        team: "team";
        member: "member";
        provider: "provider";
        default_member: "default_member";
    }>;
    subjectId: z.ZodDefault<z.ZodString>;
    period: z.ZodEnum<{
        day: "day";
        month: "month";
    }>;
    timezone: z.ZodString;
    revision: z.ZodNumber;
    enabled: z.ZodBoolean;
    notify: z.ZodEnum<{
        owner: "owner";
        none: "none";
        admins: "admins";
        both: "both";
    }>;
    points: z.ZodNullable<z.ZodUnion<readonly [z.ZodString, z.ZodPipe<z.ZodNumber, z.ZodTransform<string, number>>]>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_model_update">;
    configId: z.ZodString;
    baseVersion: z.ZodNumber;
    name: z.ZodOptional<z.ZodString>;
    contextWindow: z.ZodOptional<z.ZodNumber>;
    maxTokens: z.ZodOptional<z.ZodNumber>;
    vision: z.ZodOptional<z.ZodBoolean>;
    reasoningEfforts: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
        xhigh: "xhigh";
        max: "max";
    }>>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_config_delete">;
    configId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_recommendation_set">;
    configId: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_recommendation_clear">;
    configId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"admin_history_restore">;
    historyId: z.ZodString;
    baseVersion: z.ZodNumber;
    note: z.ZodString;
}, z.core.$strict>];
export type AdminArgs = z.infer<(typeof adminSchemas)[number]>;
type AdminChange = z.infer<(typeof changes)[number]>;
export declare const adminActions: ("admin_member_list" | "admin_member_activity" | "admin_join_request_list" | "admin_invite_list" | "admin_usage_read" | "admin_budget_list" | "admin_model_list" | "admin_catalogue_read" | "admin_history_list" | "admin_join_request_decide" | "admin_invite_create" | "admin_invite_revoke" | "admin_member_remove" | "admin_budget_set" | "admin_model_update" | "admin_config_delete" | "admin_recommendation_set" | "admin_recommendation_clear" | "admin_history_restore")[];
export declare const isAdminAction: (action: unknown) => boolean;
export declare const isAdminArgs: (args: {
    action: string;
}) => args is AdminArgs;
export declare const isAdminChange: (action: unknown) => boolean;
/** The flat parameters these actions add to `teamwork_task` for an administrator. */
export declare const adminParameters: {
    readonly userId: {
        readonly type: "string";
        readonly description: "admin_member_activity, admin_member_remove, admin_usage_read: a member's userId from admin_member_list";
    };
    readonly cursor: {
        readonly type: "string";
        readonly description: "admin_member_activity: next page";
    };
    readonly since: {
        readonly type: "string";
        readonly description: "admin_usage_read: ISO 8601 start (default 30 days before until)";
    };
    readonly until: {
        readonly type: "string";
        readonly description: "admin_usage_read: ISO 8601 end (default now)";
    };
    readonly timezone: {
        readonly type: "string";
        readonly description: "admin_usage_read, admin_budget_set: IANA zone, e.g. Asia/Shanghai";
    };
    readonly configId: {
        readonly type: "string";
        readonly description: "A model, plugin or skill id from admin_model_list or admin_catalogue_read";
    };
    readonly offset: {
        readonly type: "integer";
        readonly minimum: 0;
        readonly description: "admin_history_list: next page";
    };
    readonly requestId: {
        readonly type: "string";
        readonly description: "admin_join_request_decide: an application from admin_join_request_list";
    };
    readonly decision: {
        readonly type: "string";
        readonly enum: readonly ["approve", "reject"];
        readonly description: "admin_join_request_decide";
    };
    readonly inviteId: {
        readonly type: "string";
        readonly description: "admin_invite_revoke: from admin_invite_list";
    };
    readonly scope: {
        readonly type: "string";
        readonly enum: readonly ["team", "member", "default_member", "provider"];
        readonly description: "admin_budget_set: whose spend it limits";
    };
    readonly subjectId: {
        readonly type: "string";
        readonly description: "admin_budget_set: the member's userId for member, a provider's name for provider, empty otherwise";
    };
    readonly period: {
        readonly type: "string";
        readonly enum: readonly ["day", "month"];
        readonly description: "admin_budget_set";
    };
    readonly revision: {
        readonly type: "integer";
        readonly minimum: 0;
        readonly description: "admin_budget_set: the policy's revision from admin_budget_list, 0 for a new one";
    };
    readonly enabled: {
        readonly type: "boolean";
        readonly description: "admin_budget_set";
    };
    readonly notify: {
        readonly type: "string";
        readonly enum: readonly ["admins", "owner", "both", "none"];
        readonly description: "admin_budget_set: owner and both only for member budgets";
    };
    readonly points: {
        readonly type: readonly ["string", "null"];
        readonly description: "admin_budget_set: the points limit as a decimal string, or null for none";
    };
    readonly baseVersion: {
        readonly type: "integer";
        readonly minimum: 0;
        readonly description: "knowledge_update: version from knowledge_read; admin_model_update: the version admin_model_list shows; admin_history_restore: the current version, or 0 for a deleted item";
    };
    readonly name: {
        readonly type: "string";
        readonly maxLength: 120;
        readonly description: "admin_model_update: the model's new display name";
    };
    readonly contextWindow: {
        readonly type: "integer";
        readonly minimum: 1;
        readonly description: "admin_model_update";
    };
    readonly maxTokens: {
        readonly type: "integer";
        readonly minimum: 1;
        readonly description: "admin_model_update";
    };
    readonly vision: {
        readonly type: "boolean";
        readonly description: "admin_model_update";
    };
    readonly reasoningEfforts: {
        readonly type: "array";
        readonly items: {
            readonly type: "string";
            readonly enum: readonly ["minimal", "low", "medium", "high", "xhigh", "max"];
        };
        readonly description: "admin_model_update";
    };
    readonly version: {
        readonly type: "integer";
        readonly minimum: 1;
        readonly description: "admin_recommendation_set: the version to recommend; use admin_recommendation_clear to clear";
    };
    readonly historyId: {
        readonly type: "string";
        readonly description: "admin_history_restore: a history entry id from admin_history_list";
    };
};
/** What the member approves: one plain sentence and the exact request, in both languages the product speaks. */
export declare function adminPreview(args: AdminChange): {
    en: string;
    zh: string;
    detail: string;
};
export interface AdminCalls {
    /** A request to `teams/{teamId}{path}`; throws on a refusal, with the server's reason. */
    send(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, params?: Record<string, string>, body?: unknown): Promise<unknown>;
    /**
     * Runs a change at most once per task, action and target (src/skill-receipts.ts), returning what its first run
     * reports. `preflight` reads before the change is claimed, so a refusal there leaves the change free to try again.
     */
    once(target: string, change: () => Promise<string>, preflight?: () => Promise<void>): Promise<string>;
    /** The invitation address a token makes, in the console. */
    inviteUrl(token: string): string;
}
/** Runs one administrator action; `approved` is true only when the member approved these exact arguments. */
export declare function adminAction(calls: AdminCalls, args: AdminArgs, approved: boolean): Promise<string>;
export {};
//# sourceMappingURL=skill-admin.d.ts.map