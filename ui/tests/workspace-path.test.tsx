import { expect, test } from 'vitest';
import { fitWorkspacePath } from '../../src/web/workspace-path.js';

const fit = (path: string, width: number) => fitWorkspacePath(path, text => text.length <= width);

test('fits whole directories at both ends and drops them as space shrinks', () => {
  const path = '/home/kerwin/code/dsh-teamwork/workspaces/Project';
  expect(fit(path, path.length)).toBe(path);
  expect(fit(path, '/home/…/workspaces/Project'.length)).toBe('/home/…/workspaces/Project');
  expect(fit(path, '/…/Project'.length)).toBe('/…/Project');
  expect(fit(path, 'Project'.length)).toBe('Project');
});

test('keeps the Windows drive and full directory names when they fit', () => {
  const path = 'C:\\Users\\Someone\\Workspaces\\Project';
  const expected = 'C:\\…\\Workspaces\\Project';
  expect(fit(path, expected.length)).toBe(expected);
});

test('keeps both ends of a long hash directory in a narrow address bar',()=>{
  const result=fit('/home/user/teams/'+'1'.repeat(32)+'2'.repeat(32),30);
  expect(result.length).toBeLessThanOrEqual(30);expect(result).toMatch(/^\/home\/…\/1+…2+$/);
});
