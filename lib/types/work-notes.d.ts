import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { TeamworkClient } from './client.js';
import { type SkillReceipts } from './skill-receipts.js';
export declare const noteFolderParameter: {
    type: string;
    description: string;
};
export declare const taskNoteActions: string[];
export declare const guide = "Optional private notebook. \u9ED8\u8BA4\u4E0D\u5199\u5165\u3002\u4EC5\u6309\u660E\u786E\u8981\u6C42\u6216\u4E3A\u5DF2\u786E\u8BA4\u4E14\u5FC5\u8981\u7684\u957F\u671F\u7ED3\u8BBA\u4FDD\u5B58\uFF0C\u5DF2\u6709\u540C\u4E49\u5185\u5BB9\u4E0D\u66F4\u65B0\uFF0C\u7981\u6B62\u81EA\u52A8\u8BB0\u5F55\u4EFB\u52A1\u6D41\u6C34\u3002 \u7981\u6B62\u4E3A\u6539\u5199\u3001\u7FFB\u8BD1\u3001\u603B\u7ED3\u7B49\u4FE1\u606F\u5B8C\u6574\u7684\u4EFB\u52A1\u67E5\u7B14\u8BB0\u3002\u53EA\u5728\u786E\u5B9E\u7F3A\u5C11\u5386\u53F2\u4FE1\u606F\u3001\u660E\u786E\u8981\u6C42\u6216\u5FC5\u8981\u5199\u5165\u65F6\u4F7F\u7528\u3002 tree lists folder IDs and titles. search uses a literal substring in query. Use the bare project name alone, without extra words, suffixes like \u9879\u76EE, or spaces. read uses documentId and returns text, version and folderPath. create_folder takes title and optional parent folderId. create takes title, content, note and optional folderId (root by default). update takes documentId, baseVersion from read, complete content and note, preserving the folder. For an explicitly requested move use documentId and destination folderId (empty for root), subject to interactive confirmation. On conflict read again. Never repeat a write of uncertain outcome.";
type Tool = Parameters<Context['tools']['register']>[0];
type Task = {
    teamId: string;
    requestId: string;
    receipts: SkillReceipts;
    valid: () => boolean;
};
export declare function workNotes(client: TeamworkClient, resolve: (agent: Agent, taskTeam?: string) => string | undefined, pin?: (agent: Agent, team: string) => AbortSignal, host?: Context): {
    team: (agent: Agent, taskTeam?: string) => string | undefined;
    run: (agent: Agent, raw: unknown, signal: AbortSignal, task?: Task) => Promise<string>;
    install: (ctx: Context) => void;
    bindTask: (tool: Tool, allowed: (agent: Agent) => boolean) => void;
};
export {};
//# sourceMappingURL=work-notes.d.ts.map