// ../shared/src/knowledge-format.ts
var FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)(?:\r?\n)*/;
function splitFrontMatter(text) {
  const match = FRONT_MATTER.exec(text);
  return match ? { frontMatter: match[0], body: text.slice(match[0].length) } : { frontMatter: "", body: text };
}
var WIKILINK = /\[\[([^[\]\n]+)\]\]/g;
function parseWikiTarget(raw) {
  const bar = raw.indexOf("|");
  const target = bar === -1 ? raw : raw.slice(0, bar);
  const alias = bar === -1 ? "" : raw.slice(bar + 1).trim();
  const hash = target.indexOf("#");
  const title = (hash === -1 ? target : target.slice(0, hash)).trim();
  const heading = hash === -1 ? "" : target.slice(hash + 1).trim();
  return { title, heading, label: alias || (heading ? title ? `${title} \u203A ${heading}` : heading : title) };
}
function headingSlug(text) {
  return text.trim().toLowerCase().replace(/\s+/g, "-");
}
var FORMATTING_NOTE = "Formatting";
function planSave(stored, normalised, edited, note) {
  if (edited === stored) return [];
  if (normalised === stored) return [{ text: edited, note }];
  if (edited === normalised) return [{ text: normalised, note: FORMATTING_NOTE }];
  return [
    { text: normalised, note: FORMATTING_NOTE },
    { text: edited, note }
  ];
}
var ATTACHMENT_EXTENSIONS = /* @__PURE__ */ new Set(["png", "jpg", "jpeg", "gif", "webp", "avif", "svg", "pdf", "txt", "csv", "json", "docx", "xlsx", "pptx", "zip"]);
var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set(["png", "jpg", "jpeg", "gif", "webp", "avif", "svg"]);
var MAX_ATTACHMENT = 20 << 20;
var extension = (name) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};
function splitLeadingTitle(body, title) {
  const match = /^(\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\r?\n|$)(?:[ \t]*\r?\n)*)/.exec(body);
  if (!match || match[2].trim() !== title.trim()) return { lead: "", rest: body };
  return { lead: match[1], rest: body.slice(match[1].length) };
}
function isAttachmentName(name) {
  return ATTACHMENT_EXTENSIONS.has(extension(name.trim()));
}
function isImageName(name) {
  return IMAGE_EXTENSIONS.has(extension(name.trim()));
}
function attachmentNamesIn(text) {
  const names = /* @__PURE__ */ new Set();
  for (const m of text.matchAll(WIKILINK)) {
    const { title } = parseWikiTarget(m[1]);
    if (isAttachmentName(title)) names.add(title);
  }
  return [...names];
}
function attachmentNameOf(fileName) {
  return fileName.replace(/[[\]|#^/\\\u0000-\u001f\u007f]/g, "-").trim();
}
function pastedName(at, ext) {
  const p = (n) => String(n).padStart(2, "0");
  return `Pasted image ${at.getFullYear()}${p(at.getMonth() + 1)}${p(at.getDate())}${p(at.getHours())}${p(at.getMinutes())}${p(at.getSeconds())}.${ext}`;
}
function suggestAttachmentName(name, taken) {
  const used = new Set(taken);
  used.add(name);
  const dot = name.lastIndexOf(".");
  const stem = (dot > 0 ? name.slice(0, dot) : name).replace(/ \(\d+\)$/, "");
  const ext = dot > 0 ? name.slice(dot) : "";
  for (let n = 2; ; n++) {
    const next = `${stem} (${n})${ext}`;
    if (!used.has(next)) return next;
  }
}
function fillTemplate(text, title, today) {
  const p = (n) => String(n).padStart(2, "0");
  const date = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`;
  return text.replace(/\{\{\s*(title|date)\s*\}\}/g, (_m, key) => key === "title" ? title : date);
}
var ARTIFACT_EMBED = "artifact:";
function readableLine(line, nameOf) {
  return line.replace(/@\[([^\]\n]*)\]\(([\w-]+)\)/g, (_m, name, id) => `@${nameOf(id) ?? name}`).replace(/!?\[\[([^[\]\n]+)\]\]/g, (_m, raw) => parseWikiTarget(raw).label || raw);
}

// ../shared/src/knowledge-tree.ts
var matches = (title, query) => title.toLocaleLowerCase().includes(query);
function nestSpace(space, query = "") {
  const q = query.trim().toLocaleLowerCase();
  const ids = new Set(space.folders.map((f) => f.id));
  const build = (parentId, seen) => space.folders.filter((f) => (parentId === "" ? f.parentId === "" || !ids.has(f.parentId) : f.parentId === parentId) && !seen.has(f.id)).map((folder) => {
    const inner = new Set(seen).add(folder.id);
    return { folder, folders: build(folder.id, inner), documents: space.documents.filter((d) => d.folderId === folder.id && (!q || matches(d.title, q))) };
  }).filter((node) => !q || node.documents.length > 0 || node.folders.length > 0);
  return {
    space,
    folders: build("", /* @__PURE__ */ new Set()),
    documents: space.documents.filter((d) => (d.folderId === "" || !ids.has(d.folderId)) && (!q || matches(d.title, q)))
  };
}
function folderPaths(space) {
  const out = [];
  const walk = (nodes, path) => {
    for (const node of nodes) {
      const here = [...path, node.folder.name];
      out.push({ id: node.folder.id, path: here });
      walk(node.folders, here);
    }
  };
  walk(nestSpace(space).folders, []);
  return out;
}
function findDocument(tree, documentId) {
  for (const space of tree.spaces) {
    const document = space.documents.find((d) => d.id === documentId);
    if (document) return { space, document };
  }
  return null;
}
function resolveWikiLink(tree, raw, from) {
  const target = parseWikiTarget(raw);
  const anchor = target.heading ? headingSlug(target.heading) : "";
  if (!target.title) return target.heading ? { documentId: from.documentId, anchor, label: target.label } : null;
  const all = tree.spaces.flatMap((space) => space.documents.map((document) => ({ space, document })));
  const lower = target.title.toLocaleLowerCase();
  for (const same of [(t) => t === target.title, (t) => t.toLocaleLowerCase() === lower]) {
    const found = all.filter((c) => same(c.document.title));
    if (found.length > 0) {
      const pick = found.find((c) => c.space.id === from.spaceId) ?? found[0];
      return { documentId: pick.document.id, anchor, label: target.label };
    }
  }
  return null;
}
export {
  ARTIFACT_EMBED,
  ATTACHMENT_EXTENSIONS,
  MAX_ATTACHMENT,
  attachmentNameOf,
  attachmentNamesIn,
  fillTemplate,
  findDocument,
  folderPaths,
  headingSlug,
  isAttachmentName,
  isImageName,
  nestSpace,
  parseWikiTarget,
  pastedName,
  planSave,
  readableLine,
  resolveWikiLink,
  splitFrontMatter,
  splitLeadingTitle,
  suggestAttachmentName
};
