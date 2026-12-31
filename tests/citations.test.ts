import { expect, test } from 'vitest';
import { CITATION_GUIDE, documentReferences } from '../src/citations.js';
import { knowledgeGuide } from '../src/session-team.js';

test('assistant and team sessions share the citation format', () => {
  expect(knowledgeGuide('Core')).toContain(CITATION_GUIDE);
});

test('copyable references skip metadata, code and duplicate headings', () => {
  const text = '---\n# Metadata\n---\n## AwesomeBuilders 收录数据看板\n~~~\n# Code\n~~~\n## AwesomeBuilders 收录数据看板';
  expect(documentReferences('d', 5, text)).toEqual({
    citation: 'knowledge:d@5',
    sections: [{ title: 'AwesomeBuilders 收录数据看板', citation: 'knowledge:d@5#awesomebuilders-收录数据看板' }],
  });
});
