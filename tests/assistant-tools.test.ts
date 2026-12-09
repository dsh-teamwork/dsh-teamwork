import { describe, expect, it } from 'vitest';
import { checkFilters, nativePresetDraft } from '../src/assistant-tools.js';
import { speaking } from '../src/messages.js';

describe('assistant read filters', () => {
  it('takes the names the server reads for a period of usage', () => {
    expect(() => checkFilters('usage', { since: '2026-11-01T00:00:00Z', until: '2026-12-01T00:00:00Z' })).not.toThrow();
    expect(() => checkFilters('export', { since: '2026-11-01T00:00:00Z', userId: 'u1' })).not.toThrow();
    expect(() => checkFilters('submissions', { state: 'pending' })).not.toThrow();
  });
  it('refuses a filter the route would silently ignore, naming the ones it takes', () => {
    expect(() => checkFilters('usage', { from: '2026-11-01' })).toThrow(/usage takes no filter from; it takes userId, configId, since, until/);
    expect(() => checkFilters('budgets', { since: '2026-11-01' })).toThrow(/it takes none/);
  });
});

describe('native preset conversion', () => {
  const host = {
    id: 'standard', name: 'Standard', plugins: [
      { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: 'Default persona' } },
      { id: 'files', name: '@deepseek-ai/dsh-tool-fs', config: { applyPatch: false } },
    ],
  };
  it('carries the display fields and persona without copying the host composition', () => {
    expect(nativePresetDraft({ ...host, id: 'deputy', name: 'Deputy', description: 'Gets work done', plugins: [
      { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: 'My role' } },
      host.plugins[1],
    ] }, host)).toEqual({
      kind: 'preset', name: 'Deputy',
      data: {
        description: 'Gets work done', systemPrompt: 'My role', outputDescription: '', instructions: '',
        requiredTools: [], optionalTools: [],
      },
    });
  });
  it('refuses changed plugin configuration instead of silently losing it', () => {
    expect(() => nativePresetDraft({ ...host, plugins: [host.plugins[0], { id: 'files', name: '@deepseek-ai/dsh-tool-fs', config: { applyPatch: true } }] }, host))
      .toThrow(/changes plugins or their settings/);
    // In the panel the refusal is in the member's language.
    expect(() => speaking('zh-CN', () => nativePresetDraft({ ...host, plugins: [host.plugins[0], { id: 'files', name: '@deepseek-ai/dsh-tool-fs', config: { applyPatch: true } }] }, host)))
      .toThrow(/改动了插件/);
  });
  it('refuses a missing or replaced persona', () => {
    expect(() => nativePresetDraft({ ...host, plugins: [host.plugins[1], host.plugins[0]] }, { ...host, plugins: [host.plugins[0]] })).toThrow(/changes plugins/);
    expect(() => nativePresetDraft({ ...host, plugins: [{ id: 'persona', name: '@deepseek-ai/dsh-persona', config: {} }, host.plugins[1]] }, host)).toThrow(/no persona prompt/);
  });
});
