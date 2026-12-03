import { expect, test } from 'vitest';
import { sessionProduced } from '../src/index.js';

test('a session counts each artifact it published once, and each knowledge change it sent', () => {
  const result = (meta: unknown) => ({ type: 'tool/result', data: { turn: 1, step: 1, meta } });
  expect(sessionProduced([
    result({ teamworkArtifact: { artifactId: 'a1', version: 1 } }),
    result({ teamworkArtifact: { artifactId: 'a1', version: 2 } }),
    result({ teamworkArtifact: { artifactId: 'a2', version: 1 } }),
    result({ teamworkKnowledgeProposal: { documentId: 'd1' } }),
    result({ teamworkKnowledgeProposal: { documentId: 'd1' } }),
    result(undefined),
    { type: 'tool/call', data: { name: 'teamwork_artifact' } },
  ])).toEqual({ artifacts: 2, proposals: 2 });
  expect(sessionProduced([])).toEqual({ artifacts: 0, proposals: 0 });
});
