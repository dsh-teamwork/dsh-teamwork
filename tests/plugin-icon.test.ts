import { describe, expect, it } from 'vitest';
import { snapshotSchema } from '../src/client.js';

// A plugin's icon is the platform's read of its package (platform ADR 0103). The panel draws it as an image, so the
// snapshot keeps only an image data URL: an address would let a page be fetched from wherever it pointed.
describe('a plugin icon in the snapshot', () => {
  const parse = (icon: unknown) => {
    const snapshot = snapshotSchema.parse({ teams: [{ teamId: 't', teamName: 'T', role: 'member',
      configs: [{ id: 'p', kind: 'plugin', name: 'Tool', version: 1, data: { package: 'tool', version: '1.0.0', icon } }] }] });
    const config = snapshot.teams[0]!.configs[0]!;
    return config.kind === 'plugin' ? config.data.icon : 'not a plugin';
  };

  it('keeps an image data URL', () => {
    const svg = 'data:image/svg+xml;base64,PHN2Zy8+';
    expect(parse(svg)).toBe(svg);
  });

  it('drops anything else without refusing the plugin', () => {
    for (const icon of ['https://tracker.example/pixel.png', 'data:text/html;base64,PGI+', 42]) expect(parse(icon)).toBeUndefined();
  });
});
