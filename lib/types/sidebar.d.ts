import { z } from 'zod';
export declare const sidebarSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        single: "single";
        teams: "teams";
    }>;
    name: z.ZodEnum<{
        short: "short";
        full: "full";
        custom: "custom";
    }>;
    customName: z.ZodString;
    logo: z.ZodString;
}, z.core.$strip>;
import type { SidebarPreferences } from './sidebar-types.js';
export declare const defaultSidebar: SidebarPreferences;
export declare const sidebarPath: (cachePath: string) => string;
export declare class SidebarPreferencesStore {
    private readonly path;
    private writes;
    constructor(path: string);
    get(): Promise<SidebarPreferences>;
    set(value: unknown): Promise<void>;
}
//# sourceMappingURL=sidebar.d.ts.map