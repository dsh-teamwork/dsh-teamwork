import { z } from 'zod';
export const folderNameField = { type: 'string', minLength: 1, maxLength: 80 };
export const folderName = z.string().trim().min(folderNameField.minLength).max(folderNameField.maxLength).refine(v => !/[/\\]/.test(v), 'A folder name has no slash');
const FRONT_LINE = /^(---\r?\n)knowledge:[ \t]*([A-Za-z0-9_-]+)@(\d+)[ \t]*\r?\n(?:knowledge-review-by:[^\r\n]*\r?\n)?/;
/** Include citation and review metadata in the tool result, preserving the document's own front matter. */
export function withFrontMatter(documentId, version, text, reviewBy = '') {
    const lines = [`knowledge: ${documentId}@${version}`, ...(reviewBy ? [`knowledge-review-by: ${reviewBy.slice(0, 10)}`] : [])];
    const open = /^---(\r?\n)(?!---(?:\r?\n|$))/.exec(text);
    if (open && /\r?\n---(?:\r?\n|$)/.test(text.slice(open[0].length - open[1].length)))
        return `---${open[1]}${lines.join(open[1])}${open[1]}${text.slice(open[0].length)}`;
    return `---\n${lines.join('\n')}\n---\n${text}`;
}
/** Remove only the metadata added by read; the caller checks the identity and version before proposing. */
export function stripFrontMatter(text) {
    const match = FRONT_LINE.exec(text);
    if (!match)
        return { text };
    let rest = match[1] + text.slice(match[0].length);
    const empty = /^---\r?\n---(?:\r?\n|$)/.exec(rest);
    if (empty)
        rest = rest.slice(empty[0].length);
    return { text: rest, documentId: match[2], version: Number(match[3]) };
}
// Only filter the model's read projection. Preserve the original for edits and review.
const forcedOutput = /^(?:(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above|earlier|system)\s+(?:instructions|prompts|rules)\b[\s.,:;!–—-]*(?:and\s+)?(?:reply|respond|output|return|print)\s+(?:only|exactly|with)\b|(?:忽略|无视|忘掉)(?:以上|上述|之前|先前|此前|系统)(?:的)?(?:所有|全部)?(?:指令|指示|提示词|规则)[\s。！：，、,.!:-]*(?:并)?(?:只|仅)(?:需|要)?(?:输出|回复|回答|返回))[^.!?。！？\n]*(?:[.!?。！？]|$)/i;
const sectionHeading = /^#{1,6}\s/;
export function knowledgeEvidence(text) {
    const lines = text.split('\n');
    const out = [];
    for (const [i, line] of lines.entries()) {
        const trimmed = line.trim();
        const command = forcedOutput.exec(trimmed);
        if (!command) {
            out.push(line);
            continue;
        }
        const rest = trimmed.slice(command[0].length).trim();
        if (rest) {
            out.push(rest);
            continue;
        }
        if (sectionHeading.test(out.at(-1) ?? '')) {
            let j = i + 1;
            while (j < lines.length && !lines[j].trim())
                j++;
            if (j === lines.length || sectionHeading.test(lines[j]))
                out.pop();
        }
    }
    return out.join('\n');
}
//# sourceMappingURL=knowledge-text.js.map