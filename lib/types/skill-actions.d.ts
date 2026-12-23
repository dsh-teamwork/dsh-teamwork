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
            readonly description: "admin_member_activity, admin_remove_member, admin_usage: a member's userId from admin_members";
        } | undefined;
        cursor?: {
            readonly type: "string";
            readonly description: "admin_member_activity: next page";
        } | undefined;
        since?: {
            readonly type: "string";
            readonly description: "admin_usage: ISO 8601 start (default 30 days before until)";
        } | undefined;
        until?: {
            readonly type: "string";
            readonly description: "admin_usage: ISO 8601 end (default now)";
        } | undefined;
        timezone?: {
            readonly type: "string";
            readonly description: "admin_usage, admin_set_budget: IANA zone, e.g. Asia/Shanghai";
        } | undefined;
        configId?: {
            readonly type: "string";
            readonly description: "A model, plugin or skill id from admin_models or admin_catalogue";
        } | undefined;
        offset?: {
            readonly type: "integer";
            readonly minimum: 0;
            readonly description: "admin_history: next page";
        } | undefined;
        requestId?: {
            readonly type: "string";
            readonly description: "admin_decide_join: an application from admin_join_requests";
        } | undefined;
        decision?: {
            readonly type: "string";
            readonly enum: readonly ["approve", "reject"];
            readonly description: "admin_decide_join";
        } | undefined;
        inviteId?: {
            readonly type: "string";
            readonly description: "admin_revoke_invite: from admin_invites";
        } | undefined;
        scope?: {
            readonly type: "string";
            readonly enum: readonly ["team", "member", "default_member", "provider"];
            readonly description: "admin_set_budget: whose spend it limits";
        } | undefined;
        subjectId?: {
            readonly type: "string";
            readonly description: "admin_set_budget: the member's userId for member, a provider's name for provider, empty otherwise";
        } | undefined;
        period?: {
            readonly type: "string";
            readonly enum: readonly ["day", "month"];
            readonly description: "admin_set_budget";
        } | undefined;
        revision?: {
            readonly type: "integer";
            readonly minimum: 0;
            readonly description: "admin_set_budget: the policy's revision from admin_budgets, 0 for a new one";
        } | undefined;
        enabled?: {
            readonly type: "boolean";
            readonly description: "admin_set_budget";
        } | undefined;
        notify?: {
            readonly type: "string";
            readonly enum: readonly ["admins", "owner", "both", "none"];
            readonly description: "admin_set_budget: owner and both only for member budgets";
        } | undefined;
        points?: {
            readonly type: readonly ["string", "null"];
            readonly description: "admin_set_budget: the points limit as a decimal string, or null for none";
        } | undefined;
        baseVersion: {
            readonly type: "integer";
            readonly minimum: 0;
            readonly description: "knowledge_update: version from knowledge_read; admin_update_model: the version admin_models shows; admin_restore: the current version, or 0 for a deleted item";
        } | {
            type: string;
            minimum: number;
            description: string;
        };
        name?: {
            readonly type: "string";
            readonly maxLength: 120;
            readonly description: "admin_update_model: the model's new display name";
        } | undefined;
        contextWindow?: {
            readonly type: "integer";
            readonly minimum: 1;
            readonly description: "admin_update_model";
        } | undefined;
        maxTokens?: {
            readonly type: "integer";
            readonly minimum: 1;
            readonly description: "admin_update_model";
        } | undefined;
        vision?: {
            readonly type: "boolean";
            readonly description: "admin_update_model";
        } | undefined;
        reasoningEfforts?: {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
                readonly enum: readonly ["minimal", "low", "medium", "high", "xhigh", "max"];
            };
            readonly description: "admin_update_model";
        } | undefined;
        historyId?: {
            readonly type: "string";
            readonly description: "admin_restore: a history entry id from admin_history";
        } | undefined;
        action: {
            type: string;
            enum: ("status" | "members" | "admin_members" | "admin_member_activity" | "admin_join_requests" | "admin_invites" | "admin_usage" | "admin_budgets" | "admin_models" | "admin_catalogue" | "admin_history" | "admin_decide_join" | "admin_create_invite" | "admin_revoke_invite" | "admin_remove_member" | "admin_set_budget" | "admin_update_model" | "admin_delete_config" | "admin_recommend" | "admin_restore" | "knowledge_create" | "guide" | "knowledge_spaces" | "knowledge_search" | "knowledge_read" | "knowledge_update" | "artifact_list" | "artifact_publish" | "loop_list" | "loop_read" | "loop_draft" | "loop_reply")[];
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