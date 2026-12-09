import { describe, expect, it } from 'vitest';
import { snapshotSchema } from '../src/client.js';

// A plugin's, skill's or MCP server's icon is the platform's read of its source (platform ADR 0104). The panel draws it
// as an image, so the snapshot keeps only an image data URL: an address would let a page be fetched from wherever it
// pointed.
describe('an item icon in the snapshot', () => {
  const items = {
    plugin: { package: 'tool', version: '1.0.0' },
    skill: { archiveId: 'a1', sha256: 'a'.repeat(64), name: 'notes', description: 'Write notes.' },
    mcp: { serverName: 'docs', transport: 'streamable-http', url: 'https://mcp.example.com/mcp' },
  };
  const parse = (kind: keyof typeof items, icon: unknown) => {
    const snapshot = snapshotSchema.parse({ teams: [{ teamId: 't', teamName: 'T', role: 'member',
      configs: [{ id: 'p', kind, name: 'Item', version: 1, data: { ...items[kind], icon } }] }] });
    const config = snapshot.teams[0]!.configs[0]!;
    return 'icon' in config.data ? config.data.icon : undefined;
  };

  it('keeps an image data URL on every kind', () => {
    for (const kind of ['plugin', 'skill', 'mcp'] as const) {
      for (const icon of ['data:image/svg+xml;base64,PHN2Zy8+', 'data:image/x-icon;base64,AAABAA==']) expect(parse(kind, icon)).toBe(icon);
    }
  });

  it('drops anything else without refusing the item', () => {
    for (const kind of ['plugin', 'skill', 'mcp'] as const) {
      for (const icon of ['https://tracker.example/pixel.png', 'data:text/html;base64,PGI+', 42]) expect(parse(kind, icon)).toBeUndefined();
    }
  });
});
