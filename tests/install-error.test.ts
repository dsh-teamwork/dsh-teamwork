import { expect, test } from 'vitest';
import { installFailureMessage } from '../src/install-error.js';
import { speaking } from '../src/messages.js';

test('install failures retain the old code-only message when DSH supplies no diagnostic',()=>{
  expect(installFailureMessage({application:'failed',error:{code:'operation-error'}})).toBe(
    'The install did not finish (operation-error). Check the diagnostics in the local plugin manager, then check again.',
  );
  expect(installFailureMessage({application:'cancelled'})).toBe(
    'The install did not finish (cancelled). Check the diagnostics in the local plugin manager, then check again.',
  );
  expect(installFailureMessage({application:'failed',error:{code:'operation-error',diagnostic:'  \n '}})).not.toContain('DSH diagnostic:');
});

test('install failures show a compact DSH diagnostic in the panel language',()=>{
  const diagnostic='(node:1) DeprecationWarning\n\n ENOENT  ENOENT: no such file or directory, open \'/tmp/missing.tgz\'\n';
  expect(installFailureMessage({application:'failed',error:{code:'operation-error',diagnostic}})).toBe(
    'The install did not finish (operation-error).\nDSH diagnostic: (node:1) DeprecationWarning ENOENT ENOENT: no such file or directory, open \'/tmp/missing.tgz\'\n Check the diagnostics in the local plugin manager, then check again.',
  );
  expect(speaking('zh-CN',()=>installFailureMessage({application:'failed',error:{code:'operation-error',diagnostic}}))).toContain(
    '安装未完成（operation-error）。\nDSH 诊断：(node:1) DeprecationWarning ENOENT ENOENT:',
  );
  const long=installFailureMessage({application:'failed',error:{code:'operation-error',diagnostic:`${'start '.repeat(200)}${'end '.repeat(200)}`}});
  expect(long).toContain(' … ');
  expect(long).toContain('end end end');
  expect(long.length).toBeLessThan(800);
});
