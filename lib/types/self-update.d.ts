import type { PluginManager } from '@deepseek-ai/dsh-plugin-manager';
type Manager = Pick<PluginManager, 'listVersions' | 'updateBundle'>;
import type { UpdateState } from './panel.js';
export declare function selfUpdater(manager: () => Manager | undefined): (target?: string, refresh?: boolean) => Promise<UpdateState>;
export {};
//# sourceMappingURL=self-update.d.ts.map