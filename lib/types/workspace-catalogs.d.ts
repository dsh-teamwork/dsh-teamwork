import { type RemoteWorkspacePolicy as Policy } from './remote-workspaces.js';
export declare function scheduleLocation(p: Policy, target: unknown): boolean;
export declare function taskVisible(p: Policy, input: unknown): boolean;
export declare function visibleModelCatalog(input: unknown, team: string | undefined): {
    groups: any[];
    routableProviders: any[];
    failures: any[];
    default: unknown;
} | undefined;
//# sourceMappingURL=workspace-catalogs.d.ts.map