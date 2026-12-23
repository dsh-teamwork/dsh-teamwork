import { z } from 'zod';

export const folderNameField = { type: 'string', minLength: 1, maxLength: 80 } as const;
export const folderName = z.string().trim().min(folderNameField.minLength).max(folderNameField.maxLength).refine(v => !/[/\\]/.test(v), 'A folder name has no slash');

const FRONT_LINE = /^(---\r?\n)knowledge:[ \t]*([A-Za-z0-9_-]+)@(\d+)[ \t]*\r?\n(?:knowledge-review-by:[^\r\n]*\r?\n)?/;

/** Include citation and review metadata in the tool result, preserving the document's own front matter. */
export function withFrontMatter(documentId: string, version: number, text: string, reviewBy = '') {
  const lines = [`knowledge: ${documentId}@${version}`, ...(reviewBy ? [`knowledge-review-by: ${reviewBy.slice(0, 10)}`] : [])];
  const open = /^---(\r?\n)(?!---(?:\r?\n|$))/.exec(text);
  if (open && /\r?\n---(?:\r?\n|$)/.test(text.slice(open[0].length - open[1].length))) return `---${open[1]}${lines.join(open[1])}${open[1]}${text.slice(open[0].length)}`;
  return `---\n${lines.join('\n')}\n---\n${text}`;
}

/** Remove only the metadata added by read; the caller checks the identity and version before proposing. */
export function stripFrontMatter(text: string): { text: string; documentId?: string; version?: number } {
  const match = FRONT_LINE.exec(text);
  if (!match) return { text };
  let rest = match[1] + text.slice(match[0].length);
  const empty = /^---\r?\n---(?:\r?\n|$)/.exec(rest);
  if (empty) rest = rest.slice(empty[0].length);
  return { text: rest, documentId: match[2], version: Number(match[3]) };
}
