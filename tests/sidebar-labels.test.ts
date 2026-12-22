import { expect, it } from 'vitest';
import { words } from '../src/web/messages.js';

it('keeps MCP in the Chinese connector sidebar label', () => {
  expect(words('zh-CN')('tabs.connectors')).toBe('MCP 连接器');
});
