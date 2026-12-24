/** The explicit Teamwork task's restricted tools. The Host owns the binding, request and step identities. */
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import { guides } from './bundled-skills.js';
import type { TeamworkClient } from './client.js';
import { type SkillReceipts } from './skill-receipts.js';
export interface SkillActionContext {
    client: TeamworkClient;
    agent: Agent;
    teamId: string;
    accountId: string;
    requestId: string;
    receipts: SkillReceipts;
    /** Recheck the trusted task, account, session and binding, including after asynchronous work. */
    valid: () => boolean;
    onGuide?: (name: typeof guides[number]) => void;
    signal?: AbortSignal;
    /** True only after the member approved these exact arguments in DSH (src/skill-approval.ts), for this task. */
    approved?: boolean;
    /** A standalone panel must not disclose the source team's conversation identifier. */
    isolatedOrigin?: string;
}
export declare const knowledgeCreation: z.ZodObject<{
    action: z.ZodLiteral<"knowledge_create">;
    spaceId: z.ZodString;
    title: z.ZodString;
    content: z.ZodString;
    note: z.ZodString;
    folders: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
/** The team's role for this member, as the signed-in snapshot reads it; the server still decides every request. */
export declare const isTeamAdmin: (client: TeamworkClient, teamId: string) => boolean;
export declare const skillActionParameters: (admin: boolean) => {
    type: "object";
    properties: {
        version: {
            type: string;
            minimum: number;
            description: string;
        };
        userId?: {
            readonly type: "string";
            readonly description: "admin_member_activity, admin_member_remove, admin_usage_read: a member's userId from admin_member_list";
        } | undefined;
        cursor?: {
            readonly type: "string";
            readonly description: "admin_member_activity: next page";
        } | undefined;
        since?: {
            readonly type: "string";
            readonly description: "admin_usage_read: ISO 8601 start (default 30 days before until)";
        } | undefined;
        until?: {
            readonly type: "string";
            readonly description: "admin_usage_read: ISO 8601 end (default now)";
        } | undefined;
        timezone?: {
            readonly type: "string";
            readonly description: "admin_usage_read, admin_budget_set: IANA zone, e.g. Asia/Shanghai";
        } | undefined;
        configId?: {
            readonly type: "string";
            readonly description: "A model, plugin or skill id from admin_model_list or admin_catalogue_read";
        } | undefined;
        offset?: {
            readonly type: "integer";
            readonly minimum: 0;
            readonly description: "admin_history_list: next page";
        } | undefined;
        requestId?: {
            readonly type: "string";
            readonly description: "admin_join_request_decide: an application from admin_join_request_list";
        } | undefined;
        decision?: {
            readonly type: "string";
            readonly enum: readonly ["approve", "reject"];
            readonly description: "admin_join_request_decide";
        } | undefined;
        inviteId?: {
            readonly type: "string";
            readonly description: "admin_invite_revoke: from admin_invite_list";
        } | undefined;
        scope?: {
            readonly type: "string";
            readonly enum: readonly ["team", "member", "default_member", "provider"];
            readonly description: "admin_budget_set: whose spend it limits";
        } | undefined;
        subjectId?: {
            readonly type: "string";
            readonly description: "admin_budget_set: the member's userId for member, a provider's name for provider, empty otherwise";
        } | undefined;
        period?: {
            readonly type: "string";
            readonly enum: readonly ["day", "month"];
            readonly description: "admin_budget_set";
        } | undefined;
        revision?: {
            readonly type: "integer";
            readonly minimum: 0;
            readonly description: "admin_budget_set: the policy's revision from admin_budget_list, 0 for a new one";
        } | undefined;
        enabled?: {
            readonly type: "boolean";
            readonly description: "admin_budget_set";
        } | undefined;
        notify?: {
            readonly type: "string";
            readonly enum: readonly ["admins", "owner", "both", "none"];
            readonly description: "admin_budget_set: owner and both only for member budgets";
        } | undefined;
        points?: {
            readonly type: readonly ["string", "null"];
            readonly description: "admin_budget_set: the points limit as a decimal string, or null for none";
        } | undefined;
        baseVersion: {
            readonly type: "integer";
            readonly minimum: 0;
            readonly description: "knowledge_update: version from knowledge_read; admin_model_update: the version admin_model_list shows; admin_history_restore: the current version, or 0 for a deleted item";
        } | {
            type: string;
            minimum: number;
            description: string;
        };
        name?: {
            readonly type: "string";
            readonly maxLength: 120;
            readonly description: "admin_model_update: the model's new display name";
        } | undefined;
        contextWindow?: {
            readonly type: "integer";
            readonly minimum: 1;
            readonly description: "admin_model_update";
        } | undefined;
        maxTokens?: {
            readonly type: "integer";
            readonly minimum: 1;
            readonly description: "admin_model_update";
        } | undefined;
        vision?: {
            readonly type: "boolean";
            readonly description: "admin_model_update";
        } | undefined;
        reasoningEfforts?: {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
                readonly enum: readonly ["minimal", "low", "medium", "high", "xhigh", "max"];
            };
            readonly description: "admin_model_update";
        } | undefined;
        historyId?: {
            readonly type: "string";
            readonly description: "admin_history_restore: a history entry id from admin_history_list";
        } | undefined;
        action: {
            type: string;
            enum: ("admin_member_list" | "admin_member_activity" | "admin_join_request_list" | "admin_invite_list" | "admin_usage_read" | "admin_budget_list" | "admin_model_list" | "admin_catalogue_read" | "admin_history_list" | "admin_join_request_decide" | "admin_invite_create" | "admin_invite_revoke" | "admin_member_remove" | "admin_budget_set" | "admin_model_update" | "admin_config_delete" | "admin_recommendation_set" | "admin_recommendation_clear" | "admin_history_restore" | "knowledge_create" | "team_status" | "guide" | "team_members" | "knowledge_tree" | "knowledge_search" | "knowledge_read" | "knowledge_update" | "artifact_list" | "artifact_create" | "loop_list" | "loop_read" | "loop_draft_request" | "loop_draft_reply")[];
            description: string;
        };
        guide: {
            type: string;
            enum: ("live-pages" | "research" | "slides")[];
            description: string;
        };
        query: {
            type: string;
            minLength: number;
            maxLength: number;
            description: string;
        };
        documentId: {
            type: string;
            description: string;
        };
        spaceId: {
            type: string;
            description: string;
        };
        folders: {
            type: string;
            maxItems: number;
            items: {
                readonly type: "string";
                readonly minLength: 1;
                readonly maxLength: 80;
            };
            description: string;
        };
        title: {
            type: string;
            maxLength: number;
            description: string;
        };
        content: {
            type: string;
            minLength: number;
            description: string;
        };
        note: {
            type: string;
            maxLength: number;
            description: string;
        };
        list: {
            type: string;
            enum: string[];
            description: string;
        };
        before: {
            type: string;
            description: string;
        };
        kind: {
            type: string;
            enum: string[];
            description: string;
        };
        box: {
            type: string;
            enum: ("mine" | "archived" | "done" | "waiting")[];
            description: string;
        };
        loopId: {
            type: string;
            description: string;
        };
        body: {
            type: string;
            maxLength: number;
            description: string;
        };
        to: {
            type: string;
            minItems: number;
            maxItems: number;
            items: {
                type: string;
            };
            description: string;
        };
        refs: {
            type: string;
            maxItems: number;
            items: {
                type: string;
            };
            description: string;
        };
    };
    required: string[];
    additionalProperties: boolean;
};
export declare function skillAction(ctx: SkillActionContext, input: unknown): Promise<string>;
//# sourceMappingURL=skill-actions.d.ts.map