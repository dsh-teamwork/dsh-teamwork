/** The explicit Teamwork task's restricted tools. The Host owns the binding, request and step identities. */
import type { Agent } from '@deepseek-ai/dsh-agent';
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
    signal?: AbortSignal;
    /** True only after the Host consumed approval for these exact arguments and this task. */
    approvedUpdate?: boolean;
    /** A standalone panel must not disclose the source team's conversation identifier. */
    isolatedOrigin?: string;
}
export declare const skillActionParameters: {
    type: "object";
    properties: {
        action: {
            type: string;
            enum: ("members" | "knowledge_spaces" | "knowledge_search" | "knowledge_read" | "knowledge_update" | "knowledge_create" | "artifact_list" | "artifact_publish" | "loop_list" | "loop_read" | "loop_draft" | "loop_reply")[];
            description: string;
        };
        query: {
            type: string;
            maxLength: number;
            description: string;
        };
        documentId: {
            type: string;
            description: string;
        };
        baseVersion: {
            type: string;
            minimum: number;
            description: string;
        };
        spaceId: {
            type: string;
            description: string;
        };
        folders: {
            type: string;
            items: {
                type: string;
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
            enum: string[];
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
            items: {
                type: string;
            };
            description: string;
        };
        refs: {
            type: string;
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