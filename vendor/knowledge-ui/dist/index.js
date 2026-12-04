// src/words.ts
import { createContext, createElement, useContext, useMemo } from "react";
import { createTranslator } from "use-intl";

// messages/en.json
var en_default = {
  editor: {
    kinds: {
      note: "Note",
      info: "Info",
      tip: "Tip",
      success: "Success",
      question: "Question",
      warning: "Warning",
      danger: "Danger",
      bug: "Bug",
      example: "Example",
      quote: "Quote"
    },
    calloutKind: "Callout type",
    calloutFold: "Folding",
    foldNone: "Always open",
    foldOpen: "Foldable, open",
    foldClosed: "Foldable, folded",
    toggleFold: "Fold or unfold",
    diagramError: "This diagram's source has an error, so it cannot be drawn.",
    slash: {
      label: "Insert a block",
      empty: "No block matches",
      heading1: "Heading 1",
      heading2: "Heading 2",
      heading3: "Heading 3",
      bulletList: "Bulleted list",
      orderedList: "Numbered list",
      taskList: "Task list",
      quote: "Quote",
      callout: "Callout",
      codeBlock: "Code block",
      diagram: "Diagram",
      table: "Table",
      divider: "Divider",
      attach: "Image or file",
      artifact: "Artifact"
    },
    mention: {
      label: "Mention a member",
      empty: "No member matches"
    },
    format: {
      label: "Format",
      bold: "Bold",
      italic: "Italic",
      strike: "Strikethrough",
      code: "Code",
      link: "Link",
      linkPlaceholder: "Paste or type a link, then Enter",
      unlink: "Remove the link",
      comment: "Comment",
      turnInto: "Turn into"
    },
    turn: {
      paragraph: "Text",
      heading1: "Heading 1",
      heading2: "Heading 2",
      heading3: "Heading 3",
      bulletList: "Bulleted list",
      orderedList: "Numbered list",
      taskList: "To-do list",
      quote: "Quote",
      codeBlock: "Code"
    },
    placeholder: "Type / to insert, @ to mention, [[ to link a document",
    handle: {
      add: "Add a line below",
      menu: "Drag to move, or click for more",
      duplicate: "Duplicate",
      delete: "Delete",
      copyLink: "Copy a link to this heading"
    },
    link: {
      label: "Link a document",
      empty: "No document has that title. Close with ]] to link it anyway."
    }
  },
  diff: {
    between: "{before} \u2192 {after}",
    stats: "{added, plural, one {# line added} other {# lines added}}, {removed, plural, one {# removed} other {# removed}}",
    none: "No difference.",
    hidden: "{n, plural, one {# unchanged line} other {# unchanged lines}}",
    added: "Added: ",
    removed: "Removed: "
  }
};

// messages/zh-CN.json
var zh_CN_default = {
  editor: {
    kinds: {
      note: "\u5907\u6CE8",
      info: "\u4FE1\u606F",
      tip: "\u63D0\u793A",
      success: "\u6210\u529F",
      question: "\u95EE\u9898",
      warning: "\u8B66\u544A",
      danger: "\u5371\u9669",
      bug: "\u7F3A\u9677",
      example: "\u793A\u4F8B",
      quote: "\u5F15\u7528"
    },
    calloutKind: "\u6807\u6CE8\u7C7B\u578B",
    calloutFold: "\u6298\u53E0\u65B9\u5F0F",
    foldNone: "\u59CB\u7EC8\u5C55\u5F00",
    foldOpen: "\u53EF\u6298\u53E0\uFF0C\u9ED8\u8BA4\u5C55\u5F00",
    foldClosed: "\u53EF\u6298\u53E0\uFF0C\u9ED8\u8BA4\u6298\u53E0",
    toggleFold: "\u6298\u53E0\u6216\u5C55\u5F00",
    diagramError: "\u56FE\u8868\u6E90\u7801\u6709\u8BEF\uFF0C\u65E0\u6CD5\u7ED8\u5236\u3002",
    slash: {
      label: "\u63D2\u5165\u5757",
      empty: "\u6CA1\u6709\u5339\u914D\u7684\u5757",
      heading1: "\u4E00\u7EA7\u6807\u9898",
      heading2: "\u4E8C\u7EA7\u6807\u9898",
      heading3: "\u4E09\u7EA7\u6807\u9898",
      bulletList: "\u65E0\u5E8F\u5217\u8868",
      orderedList: "\u6709\u5E8F\u5217\u8868",
      taskList: "\u4EFB\u52A1\u5217\u8868",
      quote: "\u5F15\u7528",
      callout: "\u6807\u6CE8",
      codeBlock: "\u4EE3\u7801\u5757",
      diagram: "\u56FE\u8868",
      table: "\u8868\u683C",
      divider: "\u5206\u5272\u7EBF",
      attach: "\u56FE\u7247\u6216\u6587\u4EF6",
      artifact: "\u5171\u4EAB\u9875\u9762"
    },
    mention: {
      label: "\u63D0\u5230\u6210\u5458",
      empty: "\u6CA1\u6709\u5339\u914D\u7684\u6210\u5458"
    },
    format: {
      label: "\u683C\u5F0F",
      bold: "\u52A0\u7C97",
      italic: "\u659C\u4F53",
      strike: "\u5220\u9664\u7EBF",
      code: "\u4EE3\u7801",
      link: "\u94FE\u63A5",
      linkPlaceholder: "\u7C98\u8D34\u6216\u8F93\u5165\u94FE\u63A5\uFF0C\u6309\u56DE\u8F66",
      unlink: "\u79FB\u9664\u94FE\u63A5",
      comment: "\u8BC4\u8BBA",
      turnInto: "\u8F6C\u6362\u4E3A"
    },
    turn: {
      paragraph: "\u6B63\u6587",
      heading1: "\u6807\u9898 1",
      heading2: "\u6807\u9898 2",
      heading3: "\u6807\u9898 3",
      bulletList: "\u65E0\u5E8F\u5217\u8868",
      orderedList: "\u6709\u5E8F\u5217\u8868",
      taskList: "\u5F85\u529E\u5217\u8868",
      quote: "\u5F15\u7528",
      codeBlock: "\u4EE3\u7801\u5757"
    },
    placeholder: "\u8F93\u5165 / \u63D2\u5165\u5185\u5BB9\uFF0C@ \u63D0\u5230\u6210\u5458\uFF0C[[ \u5F15\u7528\u6587\u6863",
    handle: {
      add: "\u5728\u4E0B\u65B9\u6DFB\u52A0\u4E00\u884C",
      menu: "\u62D6\u52A8\u53EF\u79FB\u52A8\uFF0C\u70B9\u51FB\u67E5\u770B\u66F4\u591A",
      duplicate: "\u590D\u5236\u4E00\u4EFD",
      delete: "\u5220\u9664",
      copyLink: "\u590D\u5236\u8FD9\u4E00\u8282\u7684\u94FE\u63A5"
    },
    link: {
      label: "\u5F15\u7528\u6587\u6863",
      empty: "\u6CA1\u6709\u8FD9\u4E2A\u6807\u9898\u7684\u6587\u6863\u3002\u8F93\u5165 ]] \u4E5F\u53EF\u4EE5\u5148\u5199\u4E0A\u94FE\u63A5\u3002"
    }
  },
  diff: {
    between: "{before} \u2192 {after}",
    stats: "\u65B0\u589E {added} \u884C\uFF0C\u5220\u9664 {removed} \u884C",
    none: "\u6CA1\u6709\u5DEE\u5F02\u3002",
    hidden: "{n} \u884C\u672A\u6539\u52A8",
    added: "\u65B0\u589E\uFF1A",
    removed: "\u5220\u9664\uFF1A"
  }
};

// src/words.ts
var Locale = createContext("en");
function KnowledgeUIProvider({ locale, children }) {
  return createElement(Locale.Provider, { value: locale }, children);
}
function useWords(namespace) {
  const locale = useContext(Locale);
  return useMemo(() => createTranslator({ locale, messages: locale === "zh-CN" ? zh_CN_default : en_default, namespace }), [locale, namespace]);
}

// src/editor.tsx
import { defaultValueCtx, Editor, editorViewCtx as editorViewCtx4, editorViewOptionsCtx, rootCtx, remarkStringifyOptionsCtx } from "@milkdown/kit/core";
import { commonmark, headingIdGenerator } from "@milkdown/kit/preset/commonmark";
import { gfm } from "@milkdown/kit/preset/gfm";
import { history } from "@milkdown/kit/plugin/history";
import { InputRule as InputRule2 } from "@milkdown/kit/prose/inputrules";
import { DOMSerializer } from "@milkdown/kit/prose/model";
import { block, BlockProvider } from "@milkdown/kit/plugin/block";
import { Plugin as Plugin4, TextSelection as TextSelection4 } from "@milkdown/kit/prose/state";
import { Decoration as Decoration2, DecorationSet as DecorationSet2 } from "@milkdown/kit/prose/view";
import { $inputRule as $inputRule2, $node as $node2, $prose as $prose4, $remark as $remark2, $view as $view2, getMarkdown } from "@milkdown/kit/utils";
import { forwardRef, useEffect as useEffect2, useImperativeHandle, useRef as useRef2, useState as useState3 } from "react";
import { createPortal } from "react-dom";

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
var CALLOUT = /^\[!([A-Za-z][\w-]*)\]([+-]?)(?:[ \t]+|$)/;
var CALLOUT_KINDS = ["note", "info", "tip", "success", "question", "warning", "danger", "bug", "example", "quote"];
var FAMILIES = {
  note: "brand",
  info: "brand",
  todo: "brand",
  abstract: "brand",
  summary: "brand",
  tldr: "brand",
  tip: "success",
  hint: "success",
  important: "success",
  success: "success",
  check: "success",
  done: "success",
  question: "signal",
  help: "signal",
  faq: "signal",
  warning: "signal",
  caution: "signal",
  attention: "signal",
  danger: "destructive",
  error: "destructive",
  failure: "destructive",
  fail: "destructive",
  missing: "destructive",
  bug: "destructive",
  example: "muted",
  quote: "muted",
  cite: "muted"
};
function calloutFamily(kind) {
  return FAMILIES[kind.toLowerCase()] ?? "brand";
}
function knownCalloutKind(kind) {
  const lower = kind.toLowerCase();
  return CALLOUT_KINDS.includes(lower) ? lower : null;
}
var DIAGRAM_LANGUAGE = "mermaid";
var ARTIFACT_EMBED = "artifact:";
function readableLine(line, nameOf) {
  return line.replace(/@\[([^\]\n]*)\]\(([\w-]+)\)/g, (_m, name, id) => `@${nameOf(id) ?? name}`).replace(/!?\[\[([^[\]\n]+)\]\]/g, (_m, raw) => parseWikiTarget(raw).label || raw);
}

// src/blocks.ts
import { codeBlockSchema, paragraphSchema } from "@milkdown/kit/preset/commonmark";
import { InputRule } from "@milkdown/kit/prose/inputrules";
import { TextSelection } from "@milkdown/kit/prose/state";
import { $inputRule, $node, $remark, $view } from "@milkdown/kit/utils";
function toCallout(quote) {
  const first = quote.children?.[0];
  const head = first?.type === "paragraph" ? first.children?.[0] : void 0;
  if (!first || head?.type !== "text" || head.value === void 0) return null;
  const match = CALLOUT.exec(head.value);
  if (!match) return null;
  const rest = [{ type: "text", value: head.value.slice(match[0].length) }, ...(first.children ?? []).slice(1)];
  const title = [];
  let body = [];
  for (let i = 0; i < rest.length; i++) {
    const node = rest[i];
    if (node.type === "text" && node.value?.includes("\n")) {
      const at = node.value.indexOf("\n");
      title.push({ type: "text", value: node.value.slice(0, at) });
      const after = node.value.slice(at + 1);
      body = [...after ? [{ type: "text", value: after }] : [], ...rest.slice(i + 1)];
      break;
    }
    if (node.type === "break") {
      body = rest.slice(i + 1);
      break;
    }
    title.push(node);
  }
  const titled = title.filter((n) => !(n.type === "text" && !n.value));
  const last = titled.at(-1);
  if (last?.type === "text" && last.value) last.value = last.value.trimEnd();
  return {
    type: "callout",
    kind: match[1],
    fold: match[2],
    children: [
      { type: "calloutTitle", children: titled.filter((n) => !(n.type === "text" && !n.value)) },
      ...body.length ? [{ type: "paragraph", children: body }] : [],
      ...(quote.children ?? []).slice(1)
    ]
  };
}
function readCallouts(node) {
  if (!node.children) return;
  for (const child of node.children) readCallouts(child);
  node.children = node.children.map((child) => child.type === "blockquote" ? toCallout(child) ?? child : child);
}
var remarkCallout = $remark("remarkCallout", () => () => (tree) => readCallouts(tree));
function stringifyCallout(node, _parent, state, info) {
  const exit = state.enter("blockquote");
  const tracker = state.createTracker(info);
  tracker.move("> ");
  tracker.shift(2);
  const [title, ...body] = node.children ?? [];
  const head = `[!${node.kind ?? "note"}]${node.fold ?? ""}`;
  const titled = title?.children?.length ? state.containerPhrasing(title, { ...tracker.current(), before: " ", after: "\n" }) : "";
  const flow = body.length ? state.containerFlow({ type: "blockquote", children: body }, tracker.current()) : "";
  exit();
  const first = head + (titled ? ` ${titled}` : "");
  const value = flow ? `${first}
${body[0].type === "paragraph" ? "" : "\n"}${flow}` : first;
  return state.indentLines(value, (line, _i, blank) => `>${blank ? "" : " "}${line}`);
}
var calloutTitleNode = $node("calloutTitle", () => ({
  content: "inline*",
  defining: true,
  parseDOM: [{ tag: "div.knowledge-callout-title" }],
  toDOM: () => ["div", { class: "knowledge-callout-title" }, 0],
  parseMarkdown: {
    match: (node) => node.type === "calloutTitle",
    runner: (state, node, type) => {
      state.openNode(type);
      if (node.children) state.next(node.children);
      state.closeNode();
    }
  },
  toMarkdown: {
    match: (node) => node.type.name === "calloutTitle",
    runner: (state, node) => {
      state.openNode("calloutTitle");
      state.next(node.content);
      state.closeNode();
    }
  }
}));
var calloutNode = $node("callout", () => ({
  group: "block",
  content: "calloutTitle block*",
  defining: true,
  attrs: { kind: { default: "note" }, fold: { default: "" } },
  parseDOM: [{
    tag: "div[data-callout]",
    contentElement: ".knowledge-callout-body",
    getAttrs: (dom) => ({ kind: dom.dataset.callout ?? "note", fold: dom.dataset.fold ?? "" })
  }],
  toDOM: (node) => ["div", { class: "knowledge-callout", "data-callout": node.attrs.kind, "data-fold": node.attrs.fold, "data-family": calloutFamily(String(node.attrs.kind)) }, ["div", { class: "knowledge-callout-body" }, 0]],
  parseMarkdown: {
    match: (node) => node.type === "callout",
    runner: (state, node, type) => {
      const md = node;
      state.openNode(type, { kind: md.kind ?? "note", fold: md.fold ?? "" });
      if (node.children) state.next(node.children);
      state.closeNode();
    }
  },
  toMarkdown: {
    match: (node) => node.type.name === "callout",
    runner: (state, node) => {
      state.openNode("callout", void 0, { kind: node.attrs.kind, fold: node.attrs.fold });
      state.next(node.content);
      state.closeNode();
    }
  }
}));
function option(value, label, selected) {
  const o = document.createElement("option");
  o.value = value;
  o.textContent = label;
  o.selected = selected;
  return o;
}
function calloutView(words2) {
  return $view(calloutNode, () => (initial, view, getPos) => {
    let node = initial;
    const dom = document.createElement("div");
    dom.className = "knowledge-callout";
    const label = document.createElement("div");
    label.className = "knowledge-callout-label";
    label.setAttribute("contenteditable", "false");
    const controls = document.createElement("div");
    controls.className = "knowledge-callout-controls";
    controls.setAttribute("contenteditable", "false");
    const body = document.createElement("div");
    body.className = "knowledge-callout-body";
    dom.append(label, controls, body);
    let folded = node.attrs.fold === "-";
    const change = (attrs) => {
      const pos = getPos();
      if (pos === void 0) return;
      view.dispatch(view.state.tr.setNodeMarkup(pos, void 0, { ...node.attrs, ...attrs }));
    };
    const paint = () => {
      const kind = String(node.attrs.kind);
      const fold = String(node.attrs.fold);
      dom.dataset.callout = kind;
      dom.dataset.family = calloutFamily(kind);
      dom.dataset.fold = fold;
      dom.classList.toggle("is-folded", folded && fold !== "");
      dom.classList.toggle("is-untitled", node.firstChild?.content.size === 0);
      label.textContent = words2.current.kind(kind);
      controls.replaceChildren();
      if (view.editable) {
        const kinds = document.createElement("select");
        kinds.ariaLabel = words2.current.kindLabel;
        const known = CALLOUT_KINDS.includes(kind.toLowerCase());
        for (const k of known ? CALLOUT_KINDS : [kind, ...CALLOUT_KINDS]) kinds.append(option(k, words2.current.kind(k), k === kind.toLowerCase() || k === kind));
        kinds.onchange = () => change({ kind: kinds.value });
        const folds = document.createElement("select");
        folds.ariaLabel = words2.current.foldLabel;
        folds.append(option("", words2.current.fold.none, fold === ""), option("+", words2.current.fold.open, fold === "+"), option("-", words2.current.fold.closed, fold === "-"));
        folds.onchange = () => {
          folded = folds.value === "-";
          change({ fold: folds.value });
        };
        controls.append(kinds, folds);
      } else if (fold !== "") {
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "knowledge-callout-toggle";
        toggle.ariaLabel = words2.current.toggle;
        toggle.ariaExpanded = String(!folded);
        toggle.onclick = () => {
          folded = !folded;
          paint();
        };
        controls.append(toggle);
      }
    };
    paint();
    return {
      dom,
      contentDOM: body,
      update: (next) => {
        if (next.type !== node.type) return false;
        node = next;
        paint();
        return true;
      },
      stopEvent: (event) => label.contains(event.target) || controls.contains(event.target),
      ignoreMutation: (mutation) => label.contains(mutation.target) || controls.contains(mutation.target)
    };
  });
}
var calloutInputRule = $inputRule((ctx) => new InputRule(/^\[!([A-Za-z][\w-]*)\]([+-]?)\s$/, (state, match, start, end) => {
  const $start = state.doc.resolve(start);
  if ($start.parent.type.name !== "paragraph" || $start.parentOffset !== 0 || $start.depth < 2) return null;
  const quote = $start.node(-1);
  if (quote.type.name !== "blockquote" || $start.index(-1) !== 0) return null;
  const rest = $start.parent.content.cut(end - $start.start());
  const body = [];
  if (rest.size > 0) body.push(paragraphSchema.type(ctx).create(null, rest));
  quote.forEach((child, _offset, i) => {
    if (i > 0) body.push(child);
  });
  const callout = calloutNode.type(ctx).create({ kind: match[1], fold: match[2] }, [calloutTitleNode.type(ctx).create(), ...body]);
  const from = $start.before(-1);
  const tr = state.tr.replaceWith(from, $start.after(-1), callout);
  return tr.setSelection(TextSelection.create(tr.doc, from + 2));
}));
function insertCallout(view, ctx, kind = "note") {
  const { $from } = view.state.selection;
  const callout = calloutNode.type(ctx).create({ kind, fold: "" }, [calloutTitleNode.type(ctx).create()]);
  const from = $from.before();
  const tr = view.state.tr.replaceWith(from, $from.after(), callout);
  view.dispatch(tr.setSelection(TextSelection.create(tr.doc, from + 2)).scrollIntoView());
}
var loadMermaid = () => import("mermaid").then(({ default: m }) => m);
function configureKnowledgeUI(options) {
  if (options.loadMermaid) {
    loadMermaid = options.loadMermaid;
    mermaid = null;
  }
}
var mermaid = null;
var dark = () => document.documentElement.classList.contains("dark") || !!document.body?.hasAttribute("data-ds-dark-theme");
var drawn = 0;
async function drawDiagram(source) {
  mermaid ?? (mermaid = loadMermaid().then((m2) => {
    m2.initialize({ startOnLoad: false, securityLevel: "strict", theme: dark() ? "dark" : "neutral", fontFamily: "inherit" });
    return m2;
  }));
  const m = await mermaid;
  const { svg } = await m.render(`knowledge-diagram-${++drawn}`, source);
  return svg;
}
function codeBlockView(words2) {
  return $view(codeBlockSchema.node, () => (initial, view) => {
    let node = initial;
    const language = String(node.attrs.language);
    const pre = document.createElement("pre");
    if (language) pre.dataset.language = language;
    const code = document.createElement("code");
    pre.append(code);
    const same = (next) => next.type === node.type && String(next.attrs.language) === language;
    if (language !== DIAGRAM_LANGUAGE) {
      return {
        dom: pre,
        contentDOM: code,
        update: (next) => {
          if (!same(next)) return false;
          node = next;
          return true;
        }
      };
    }
    const dom = document.createElement("div");
    dom.className = "knowledge-diagram";
    const preview = document.createElement("div");
    preview.className = "knowledge-diagram-preview";
    preview.setAttribute("contenteditable", "false");
    dom.append(pre, preview);
    dom.classList.toggle("is-reading", !view.editable);
    let source = node.textContent;
    let timer;
    let turn = 0;
    const draw = () => {
      const mine = ++turn;
      drawDiagram(source).then(
        (svg) => {
          if (mine !== turn) return;
          preview.innerHTML = svg;
          preview.classList.remove("is-error");
        },
        () => {
          if (mine !== turn) return;
          preview.textContent = words2.current.diagramError;
          preview.classList.add("is-error");
        }
      );
    };
    if (source.trim()) draw();
    return {
      dom,
      contentDOM: code,
      update: (next) => {
        if (!same(next)) return false;
        node = next;
        if (next.textContent !== source) {
          source = next.textContent;
          clearTimeout(timer);
          timer = setTimeout(draw, 400);
        }
        return true;
      },
      ignoreMutation: (mutation) => preview.contains(mutation.target),
      destroy: () => clearTimeout(timer)
    };
  });
}
var MEMBER_ID = /^[\w-]{4,64}$/;
function plain(node) {
  return node.value ?? (node.children ?? []).map(plain).join("");
}
function readMentions(node) {
  if (!node.children) return;
  const out = [];
  for (const child of node.children) {
    const before = out.at(-1);
    if (child.type === "link" && MEMBER_ID.test(child.url ?? "") && !child.title && before?.type === "text" && before.value?.endsWith("@")) {
      const name = plain(child);
      before.value = before.value.slice(0, -1);
      if (!before.value) out.pop();
      out.push({ type: "mention", id: child.url, name });
      continue;
    }
    readMentions(child);
    out.push(child);
  }
  node.children = out;
}
var remarkMention = $remark("remarkMention", () => () => (tree) => readMentions(tree));
function stringifyMention(node) {
  return `@[${(node.name ?? "").replace(/[[\]\n]/g, "")}](${node.id ?? ""})`;
}
var mentionNode = $node("mention", () => ({
  group: "inline",
  inline: true,
  atom: true,
  attrs: { id: { default: "" }, name: { default: "" } },
  parseDOM: [{ tag: "span[data-mention]", getAttrs: (dom) => ({ id: dom.dataset.mention ?? "", name: dom.dataset.name ?? "" }) }],
  toDOM: (node) => ["span", { class: "knowledge-mention", "data-mention": node.attrs.id, "data-name": node.attrs.name }, `@${String(node.attrs.name)}`],
  parseMarkdown: {
    match: (node) => node.type === "mention",
    runner: (state, node, type) => {
      const md = node;
      state.addNode(type, { id: md.id ?? "", name: md.name ?? "" });
    }
  },
  toMarkdown: {
    match: (node) => node.type.name === "mention",
    runner: (state, node) => {
      state.addNode("mention", void 0, void 0, { id: node.attrs.id, name: node.attrs.name });
    }
  }
}));
function mentionView(members) {
  return $view(mentionNode, () => (node) => {
    const dom = document.createElement("span");
    dom.className = "knowledge-mention";
    dom.dataset.mention = String(node.attrs.id);
    const who = members.current(String(node.attrs.id));
    dom.textContent = `@${who?.name ?? String(node.attrs.name)}`;
    if (who) dom.title = `@${who.handle}`;
    dom.classList.toggle("is-me", who?.me === true);
    dom.classList.toggle("is-gone", who === null);
    return { dom, ignoreMutation: () => true };
  });
}

// src/comments.ts
import { Plugin, PluginKey } from "@milkdown/kit/prose/state";
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view";
import { $prose } from "@milkdown/kit/utils";
function findQuote(doc, quote) {
  if (!quote) return null;
  let found = null;
  doc.descendants((node, pos) => {
    if (found) return false;
    if (!node.isTextblock) return true;
    const positions = [];
    let text = "";
    node.forEach((child, offset) => {
      if (!child.isText || !child.text) return;
      for (let i = 0; i < child.text.length; i++) positions.push(pos + 1 + offset + i);
      text += child.text;
    });
    const at = text.indexOf(quote);
    if (at >= 0) found = { from: positions[at], to: positions[at + quote.length - 1] + 1 };
    return false;
  });
  return found;
}
var key = new PluginKey("knowledgeComments");
function commentsPlugin(marks, placed) {
  const build = (doc) => {
    const decorations = [];
    const ids = [];
    for (const c of marks.current.comments) {
      const range = findQuote(doc, c.quote);
      if (!range) continue;
      ids.push(c.id);
      decorations.push(Decoration.inline(range.from, range.to, { class: c.id === marks.current.active ? "knowledge-comment-mark is-active" : "knowledge-comment-mark", "data-comment": c.id }));
    }
    return { set: DecorationSet.create(doc, decorations), placed: ids };
  };
  return $prose(() => new Plugin({
    key,
    state: {
      init: (_config, state) => build(state.doc),
      apply: (tr, old) => tr.getMeta(key) || tr.docChanged ? build(tr.doc) : old
    },
    props: { decorations: (state) => key.getState(state)?.set },
    view: (view) => {
      let reported = "";
      const report = () => {
        const ids = key.getState(view.state)?.placed ?? [];
        if (ids.join("\n") === reported) return;
        reported = ids.join("\n");
        placed.current?.(ids);
      };
      report();
      return { update: report };
    }
  }));
}
function refreshComments(view) {
  view.dispatch(view.state.tr.setMeta(key, true));
}
var BLOCKS = "p, li, h1, h2, h3, h4, h5, h6, td, th, .knowledge-callout-title";
function selectedQuote(root) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  const element = (node) => node instanceof Element ? node : node.parentElement;
  const start = element(range.startContainer)?.closest(BLOCKS);
  const end = element(range.endContainer)?.closest(BLOCKS);
  if (!start || start !== end || !root.contains(start)) return null;
  const quote = selection.toString().replace(/\s+/g, " ").trim();
  if (!quote || quote.length > 500) return null;
  const document2 = root.querySelector(".ProseMirror");
  let top = start;
  while (top && top.parentElement !== document2) top = top.parentElement;
  let anchor = "";
  for (let at = top; at; at = at.previousElementSibling) {
    if (/^H[1-6]$/.test(at.tagName) && at.id) {
      anchor = at.id;
      break;
    }
  }
  const rect = range.getBoundingClientRect();
  return { quote, anchor, top: rect.bottom, left: rect.left + rect.width / 2 };
}

// src/block-handle.tsx
import { editorViewCtx as editorViewCtx2 } from "@milkdown/kit/core";
import { TextSelection as TextSelection2 } from "@milkdown/kit/prose/state";
import { Copy, GripVertical, Link2, Plus, Trash2 } from "lucide-react";
import { DropdownMenu as DropdownMenu2 } from "radix-ui";
import { useState } from "react";

// src/menu-portal.tsx
import { DropdownMenu } from "radix-ui";
import { jsx } from "react/jsx-runtime";
function MenuPortal({ children }) {
  return /* @__PURE__ */ jsx(DropdownMenu.Portal, { children: /* @__PURE__ */ jsx("div", { className: "kui contents", children }) });
}

// src/utils.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/slash.tsx
import { commandsCtx, editorViewCtx } from "@milkdown/kit/core";
import {
  createCodeBlockCommand,
  insertHrCommand,
  turnIntoTextCommand,
  wrapInBlockquoteCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
  wrapInOrderedListCommand
} from "@milkdown/kit/preset/commonmark";
import { insertTableCommand } from "@milkdown/kit/preset/gfm";
import { Plugin as Plugin2 } from "@milkdown/kit/prose/state";
import { $prose as $prose2 } from "@milkdown/kit/utils";
import { useEffect, useRef } from "react";
import { jsx as jsx2, jsxs } from "react/jsx-runtime";
var DIAGRAM_START = "flowchart LR\n  A[Start] --> B[Done]";
var ITEMS = [
  { id: "heading1", words: "heading h1 title" },
  { id: "heading2", words: "heading h2 subtitle" },
  { id: "heading3", words: "heading h3" },
  { id: "bulletList", words: "bullet list unordered ul" },
  { id: "orderedList", words: "numbered ordered list ol" },
  { id: "taskList", words: "task todo checkbox list" },
  { id: "quote", words: "quote blockquote" },
  { id: "callout", words: "callout note warning tip admonition" },
  { id: "codeBlock", words: "code block snippet" },
  { id: "diagram", words: "diagram mermaid chart flowchart" },
  { id: "table", words: "table grid" },
  { id: "divider", words: "divider rule hr line" },
  { id: "attach", words: "image file attachment upload picture" },
  { id: "artifact", words: "artifact embed report page dashboard" }
];
function findSlash(view) {
  const { selection } = view.state;
  if (!view.editable || !selection.empty) return null;
  const { $from } = selection;
  const parent = $from.parent;
  if (!parent.isTextblock || parent.type.spec.code) return null;
  const before = parent.textBetween(0, $from.parentOffset, void 0, "\uFFFC");
  const block2 = parent.type.name === "paragraph" ? /^\/([^\s/]{0,24})$/.exec(before) : null;
  if (block2) {
    const coords2 = view.coordsAtPos($from.start());
    return { kind: "block", from: $from.start(), to: selection.from, query: block2[1], left: coords2.left, top: coords2.bottom };
  }
  const link = /\[\[([^[\]\n|]{0,120})$/.exec(before);
  if (link) {
    const from2 = selection.from - link[1].length - 2;
    const coords2 = view.coordsAtPos(from2);
    return { kind: "link", from: from2, to: selection.from, query: link[1], left: coords2.left, top: coords2.bottom };
  }
  const mention = /(?:^|[\s(])@([^\s[\]()@]*(?: +[^\s[\]()@]+|@[^\s[\]()@]+)* *)$/.exec(before);
  if (!mention || mention[1].length > 80) return null;
  const from = selection.from - mention[1].length - 1;
  const coords = view.coordsAtPos(from);
  return { kind: "mention", from, to: selection.from, query: mention[1], left: coords.left, top: coords.bottom };
}
function insertMention(ctx, open, member) {
  const view = ctx.get(editorViewCtx);
  const node = mentionNode.type(ctx).create({ id: member.id, name: member.name.replace(/[[\]\n]/g, "") });
  const tr = view.state.tr.replaceWith(open.from, open.to, node);
  view.dispatch(tr.insertText(" ").scrollIntoView());
  view.focus();
}
function mentionItems(query, members) {
  const q = query.trim().replace(/ +/g, " ").toLocaleLowerCase();
  return members.filter((m) => m.name.toLocaleLowerCase().includes(q) || m.detail?.toLocaleLowerCase().includes(q)).slice(0, 8);
}
function linkItems(query, documents) {
  const q = query.trim().toLocaleLowerCase();
  const found = documents.filter((d) => d.title.toLocaleLowerCase().includes(q));
  return [...found.filter((d) => d.title.toLocaleLowerCase().startsWith(q)), ...found.filter((d) => !d.title.toLocaleLowerCase().startsWith(q))].slice(0, 8);
}
function headingQuery(query) {
  const hash = query.indexOf("#");
  return hash === -1 ? null : { title: query.slice(0, hash).trim(), heading: query.slice(hash + 1) };
}
function slashPlugin(report, keys) {
  return $prose2(() => new Plugin2({
    view: (view) => {
      report(findSlash(view));
      return { update: (next) => report(findSlash(next)), destroy: () => report(null) };
    },
    props: { handleKeyDown: (_view, event) => keys.current(event) }
  }));
}
function turnInto(ctx, kind) {
  const view = ctx.get(editorViewCtx);
  const commands = ctx.get(commandsCtx);
  switch (kind) {
    case "paragraph":
      commands.call(turnIntoTextCommand.key);
      break;
    case "heading1":
    case "heading2":
    case "heading3":
      commands.call(wrapInHeadingCommand.key, Number(kind.slice(-1)));
      break;
    case "bulletList":
      commands.call(wrapInBulletListCommand.key);
      break;
    case "orderedList":
      commands.call(wrapInOrderedListCommand.key);
      break;
    case "taskList": {
      commands.call(wrapInBulletListCommand.key);
      const { $from } = view.state.selection;
      for (let depth = $from.depth; depth > 0; depth--) {
        const node = $from.node(depth);
        if (node.type.name === "list_item") {
          view.dispatch(view.state.tr.setNodeMarkup($from.before(depth), void 0, { ...node.attrs, checked: false }));
          break;
        }
      }
      break;
    }
    case "quote":
      commands.call(wrapInBlockquoteCommand.key);
      break;
    case "codeBlock":
      commands.call(createCodeBlockCommand.key);
      break;
  }
}
function runSlash(ctx, open, id, attach, artifact) {
  const view = ctx.get(editorViewCtx);
  const commands = ctx.get(commandsCtx);
  view.dispatch(view.state.tr.delete(open.from, open.to));
  switch (id) {
    case "heading1":
    case "heading2":
    case "heading3":
    case "bulletList":
    case "orderedList":
    case "taskList":
    case "quote":
    case "codeBlock":
      turnInto(ctx, id);
      break;
    case "callout":
      insertCallout(view, ctx);
      break;
    case "diagram":
      commands.call(createCodeBlockCommand.key, DIAGRAM_LANGUAGE);
      view.dispatch(view.state.tr.insertText(DIAGRAM_START));
      break;
    case "table":
      commands.call(insertTableCommand.key, { row: 3, col: 3 });
      break;
    case "divider":
      commands.call(insertHrCommand.key);
      break;
    case "attach":
      attach?.();
      break;
    case "artifact":
      artifact?.();
      break;
  }
  view.focus();
}
function slashItems(query, name, can) {
  const q = query.toLocaleLowerCase();
  return ITEMS.filter((item) => (item.id !== "attach" || can.attach) && (item.id !== "artifact" || can.artifact) && (!q || `${item.words} ${name(item.id)}`.toLocaleLowerCase().includes(q))).map((item) => item.id);
}
function SlashMenu({ label, empty, items, active, top, left, onPick, onHover }) {
  const list = useRef(null);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return /* @__PURE__ */ jsx2(
    "div",
    {
      ref: list,
      role: "listbox",
      "aria-label": label,
      style: { top: Math.min(top + 4, window.innerHeight - Math.min(items.length * 54 + 10, 288) - 8), left: Math.max(8, Math.min(left, window.innerWidth - 288)) },
      className: "fixed z-50 flex max-h-72 w-70 max-w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg",
      onMouseDown: (event) => event.preventDefault(),
      children: items.length === 0 ? /* @__PURE__ */ jsx2("p", { className: "px-2 py-1.5 text-muted-foreground", children: empty }) : items.map((item, i) => /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          role: "option",
          "aria-selected": i === active,
          onMouseEnter: () => onHover(i),
          onClick: () => onPick(i),
          className: cn("rounded-md px-2 py-1.5 text-start [overflow-wrap:anywhere]", i === active && "bg-accent text-accent-foreground"),
          children: [
            /* @__PURE__ */ jsx2("span", { className: "block", children: item.label }),
            item.detail && /* @__PURE__ */ jsx2("span", { className: "block text-xs opacity-80", children: item.detail })
          ]
        },
        item.key
      ))
    }
  );
}

// src/block-handle.tsx
import { jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
var TURNS = ["paragraph", "heading1", "heading2", "heading3", "bulletList", "orderedList", "taskList", "quote", "codeBlock"];
var turnable = (node) => ["paragraph", "heading", "list_item", "blockquote", "code_block"].includes(node.type.name);
function BlockHandle({ provider, run, onCopyLink }) {
  const t = useWords("editor");
  const [held, setHeld] = useState(null);
  const hold = () => {
    const active = provider.current?.active;
    setHeld(active ? { pos: active.$pos.pos, node: active.node } : null);
  };
  const onHeld = (edit) => run((ctx) => {
    const at = held;
    const view = ctx.get(editorViewCtx2);
    if (!at || at.pos + at.node.nodeSize > view.state.doc.content.size || !view.state.doc.nodeAt(at.pos)?.eq(at.node)) return;
    edit(ctx, at);
    view.focus();
  });
  const into = (kind) => onHeld((ctx, at) => {
    const view = ctx.get(editorViewCtx2);
    view.dispatch(view.state.tr.setSelection(TextSelection2.near(view.state.doc.resolve(at.pos + 1))));
    turnInto(ctx, kind);
  });
  const node = held?.node;
  const button = "grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground";
  return /* @__PURE__ */ jsxs2("div", { className: "flex items-center", onPointerDown: hold, children: [
    /* @__PURE__ */ jsx3(
      "button",
      {
        type: "button",
        "aria-label": t("handle.add"),
        title: t("handle.add"),
        className: button,
        onClick: () => onHeld((ctx, at) => {
          const view = ctx.get(editorViewCtx2);
          const after = at.pos + at.node.nodeSize;
          const tr = view.state.tr.insert(after, view.state.schema.nodes.paragraph.create());
          view.dispatch(tr.setSelection(TextSelection2.create(tr.doc, after + 1)).insertText("/"));
        }),
        children: /* @__PURE__ */ jsx3(Plus, { className: "size-4", "aria-hidden": true })
      }
    ),
    /* @__PURE__ */ jsxs2(DropdownMenu2.Root, { modal: false, children: [
      /* @__PURE__ */ jsx3(DropdownMenu2.Trigger, { className: cn(button, "cursor-grab active:cursor-grabbing"), "aria-label": t("handle.menu"), title: t("handle.menu"), children: /* @__PURE__ */ jsx3(GripVertical, { className: "size-4", "aria-hidden": true }) }),
      /* @__PURE__ */ jsx3(MenuPortal, { children: /* @__PURE__ */ jsxs2(DropdownMenu2.Content, { align: "start", side: "bottom", sideOffset: 4, onCloseAutoFocus: (e) => e.preventDefault(), className: "z-50 min-w-44 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg", children: [
        node && turnable(node) && /* @__PURE__ */ jsxs2(DropdownMenu2.Sub, { children: [
          /* @__PURE__ */ jsx3(DropdownMenu2.SubTrigger, { className: "rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent data-[state=open]:bg-accent", children: t("format.turnInto") }),
          /* @__PURE__ */ jsx3(MenuPortal, { children: /* @__PURE__ */ jsx3(DropdownMenu2.SubContent, { sideOffset: 4, className: "z-50 min-w-40 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg", children: TURNS.map((kind) => /* @__PURE__ */ jsx3(DropdownMenu2.Item, { onSelect: () => into(kind), className: "rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent", children: t(`turn.${kind}`) }, kind)) }) })
        ] }),
        node?.type.name === "heading" && /* @__PURE__ */ jsxs2(
          DropdownMenu2.Item,
          {
            onSelect: () => {
              const id = held?.node.attrs.id;
              if (typeof id === "string" && id) onCopyLink(id);
            },
            className: "flex items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent",
            children: [
              /* @__PURE__ */ jsx3(Link2, { className: "size-4 text-muted-foreground", "aria-hidden": true }),
              t("handle.copyLink")
            ]
          }
        ),
        /* @__PURE__ */ jsxs2(
          DropdownMenu2.Item,
          {
            onSelect: () => onHeld((ctx, at) => {
              const view = ctx.get(editorViewCtx2);
              view.dispatch(view.state.tr.insert(at.pos + at.node.nodeSize, at.node.copy(at.node.content)));
            }),
            className: "flex items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent",
            children: [
              /* @__PURE__ */ jsx3(Copy, { className: "size-4 text-muted-foreground", "aria-hidden": true }),
              t("handle.duplicate")
            ]
          }
        ),
        /* @__PURE__ */ jsxs2(
          DropdownMenu2.Item,
          {
            onSelect: () => onHeld((ctx, at) => {
              const view = ctx.get(editorViewCtx2);
              view.dispatch(view.state.tr.delete(at.pos, at.pos + at.node.nodeSize));
            }),
            className: "flex items-center gap-2 rounded-md px-2 py-1.5 text-destructive outline-none data-[highlighted]:bg-accent",
            children: [
              /* @__PURE__ */ jsx3(Trash2, { className: "size-4", "aria-hidden": true }),
              t("handle.delete")
            ]
          }
        )
      ] }) })
    ] })
  ] });
}

// src/format-bar.tsx
import { commandsCtx as commandsCtx2, editorViewCtx as editorViewCtx3 } from "@milkdown/kit/core";
import { toggleEmphasisCommand, toggleInlineCodeCommand, toggleLinkCommand, toggleStrongCommand, updateLinkCommand } from "@milkdown/kit/preset/commonmark";
import { toggleStrikethroughCommand } from "@milkdown/kit/preset/gfm";
import { Plugin as Plugin3, TextSelection as TextSelection3 } from "@milkdown/kit/prose/state";
import { $prose as $prose3 } from "@milkdown/kit/utils";
import { Bold, ChevronDown, Code, Italic, Link2 as Link22, MessageSquarePlus, Strikethrough, Unlink } from "lucide-react";
import { DropdownMenu as DropdownMenu3 } from "radix-ui";
import { useState as useState2 } from "react";
import { Fragment, jsx as jsx4, jsxs as jsxs3 } from "react/jsx-runtime";
var TURNS2 = ["paragraph", "heading1", "heading2", "heading3", "bulletList", "orderedList", "taskList", "quote", "codeBlock"];
function blockOf(view) {
  const { $from } = view.state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    const name = node.type.name;
    if (name === "list_item") {
      if (typeof node.attrs.checked === "boolean") return "taskList";
      return $from.node(depth - 1).type.name === "ordered_list" ? "orderedList" : "bulletList";
    }
    if (name === "blockquote") return "quote";
  }
  const parent = $from.parent;
  if (parent.type.name === "heading" && parent.attrs.level <= 3) return `heading${parent.attrs.level}`;
  if (parent.type.name === "paragraph") return "paragraph";
  return null;
}
function findFormat(view) {
  const { selection, doc, schema } = view.state;
  if (!view.editable || selection.empty || !(selection instanceof TextSelection3) || selection.$from.parent.type.spec.code) return null;
  const { from, to } = selection;
  const start = view.coordsAtPos(from);
  const marks = ["strong", "emphasis", "strike_through", "inlineCode", "link"].filter((name) => schema.marks[name] && doc.rangeHasMark(from, to, schema.marks[name]));
  let href = "";
  doc.nodesBetween(from, to, (node) => {
    href || (href = node.marks.find((m) => m.type.name === "link")?.attrs.href ?? "");
  });
  return { left: start.left, top: start.top, bottom: start.bottom, marks, block: blockOf(view), href };
}
function formatPlugin(report, askLink) {
  return $prose3(() => new Plugin3({
    props: {
      handleKeyDown: (view, event) => {
        if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return false;
        if (!findFormat(view)) return false;
        askLink();
        return true;
      }
    },
    view: (view) => {
      report(findFormat(view));
      return { update: (next) => report(findFormat(next)), destroy: () => report(null) };
    }
  }));
}
var MARK_COMMAND = {
  strong: toggleStrongCommand,
  emphasis: toggleEmphasisCommand,
  strike_through: toggleStrikethroughCommand,
  inlineCode: toggleInlineCodeCommand
};
function FormatBar({ open, run, linking, onLinking, onComment }) {
  const t = useWords("editor");
  const [href, setHref] = useState2(open.href);
  const [linkedFor, setLinkedFor] = useState2(linking);
  if (linking !== linkedFor) {
    setLinkedFor(linking);
    if (linking) setHref(open.href);
  }
  const mark = (name) => run((ctx) => ctx.get(commandsCtx2).call(MARK_COMMAND[name].key));
  const link = (next) => {
    const address = next.trim();
    run((ctx) => {
      const commands = ctx.get(commandsCtx2);
      if (!address) {
        if (open.marks.includes("link")) commands.call(toggleLinkCommand.key);
      } else if (open.marks.includes("link")) {
        commands.call(updateLinkCommand.key, { href: address });
      } else {
        commands.call(toggleLinkCommand.key, { href: address });
      }
      ctx.get(editorViewCtx3).focus();
    });
    onLinking(false);
  };
  const button = (active) => cn("grid size-7 place-items-center rounded-md hover:bg-accent", active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground");
  const icon = (name, Icon, label, keys) => /* @__PURE__ */ jsx4("button", { type: "button", "aria-pressed": open.marks.includes(name), "aria-label": label, title: `${label} (${keys})`, onClick: () => mark(name), className: button(open.marks.includes(name)), children: /* @__PURE__ */ jsx4(Icon, { className: "size-4", "aria-hidden": true }) });
  return /* @__PURE__ */ jsx4(
    "div",
    {
      role: "toolbar",
      "aria-label": t("format.label"),
      "data-format-bar": true,
      onMouseDown: (e) => {
        if (!e.target.closest("input")) e.preventDefault();
      },
      className: "fixed z-40 flex -translate-y-full items-center gap-0.5 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg",
      style: { left: Math.max(8, open.left - 8), top: open.top - 8 },
      children: linking ? /* @__PURE__ */ jsxs3(
        "form",
        {
          className: "flex items-center gap-1",
          onSubmit: (e) => {
            e.preventDefault();
            link(href);
          },
          children: [
            /* @__PURE__ */ jsx4(
              "input",
              {
                autoFocus: true,
                value: href,
                onChange: (e) => setHref(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    onLinking(false);
                    run((ctx) => ctx.get(editorViewCtx3).focus());
                  }
                },
                placeholder: t("format.linkPlaceholder"),
                "aria-label": t("format.link"),
                className: "h-7 w-64 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              }
            ),
            open.marks.includes("link") && /* @__PURE__ */ jsx4("button", { type: "button", "aria-label": t("format.unlink"), title: t("format.unlink"), onClick: () => link(""), className: button(false), children: /* @__PURE__ */ jsx4(Unlink, { className: "size-4", "aria-hidden": true }) })
          ]
        }
      ) : /* @__PURE__ */ jsxs3(Fragment, { children: [
        open.block && /* @__PURE__ */ jsxs3(DropdownMenu3.Root, { children: [
          /* @__PURE__ */ jsxs3(DropdownMenu3.Trigger, { className: "flex h-7 items-center gap-1 rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-foreground", "aria-label": t("format.turnInto"), title: t("format.turnInto"), children: [
            t(`turn.${open.block}`),
            /* @__PURE__ */ jsx4(ChevronDown, { className: "size-3.5", "aria-hidden": true })
          ] }),
          /* @__PURE__ */ jsx4(MenuPortal, { children: /* @__PURE__ */ jsx4(
            DropdownMenu3.Content,
            {
              "data-format-bar": true,
              align: "start",
              sideOffset: 6,
              onCloseAutoFocus: (e) => {
                e.preventDefault();
                run((ctx) => ctx.get(editorViewCtx3).focus());
              },
              className: "z-50 min-w-40 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg",
              children: TURNS2.map((kind) => /* @__PURE__ */ jsx4(
                DropdownMenu3.Item,
                {
                  onSelect: () => run((ctx) => {
                    turnInto(ctx, kind);
                    ctx.get(editorViewCtx3).focus();
                  }),
                  className: cn("rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent", kind === open.block && "font-medium"),
                  children: t(`turn.${kind}`)
                },
                kind
              ))
            }
          ) })
        ] }),
        open.block && /* @__PURE__ */ jsx4("span", { className: "mx-0.5 h-5 w-px bg-border", "aria-hidden": true }),
        icon("strong", Bold, t("format.bold"), "Ctrl+B"),
        icon("emphasis", Italic, t("format.italic"), "Ctrl+I"),
        icon("strike_through", Strikethrough, t("format.strike"), "Ctrl+Alt+X"),
        icon("inlineCode", Code, t("format.code"), "Ctrl+E"),
        /* @__PURE__ */ jsx4("button", { type: "button", "aria-pressed": open.marks.includes("link"), "aria-label": t("format.link"), title: `${t("format.link")} (Ctrl+K)`, onClick: () => onLinking(true), className: button(open.marks.includes("link")), children: /* @__PURE__ */ jsx4(Link22, { className: "size-4", "aria-hidden": true }) }),
        onComment && /* @__PURE__ */ jsxs3(Fragment, { children: [
          /* @__PURE__ */ jsx4("span", { className: "mx-0.5 h-5 w-px bg-border", "aria-hidden": true }),
          /* @__PURE__ */ jsxs3("button", { type: "button", onClick: onComment, className: "flex h-7 items-center gap-1.5 rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-foreground", children: [
            /* @__PURE__ */ jsx4(MessageSquarePlus, { className: "size-4", "aria-hidden": true }),
            t("format.comment")
          ] })
        ] })
      ] })
    }
  );
}

// src/editor.tsx
import { Fragment as Fragment2, jsx as jsx5, jsxs as jsxs4 } from "react/jsx-runtime";
function splitWikiLinks(node) {
  if (!node.children) return;
  const out = [];
  for (const child of node.children) {
    if (child.type === "text" && child.value?.includes("[[")) {
      const value = child.value;
      let last = 0;
      for (const m of value.matchAll(WIKILINK)) {
        const embed = m.index > last && value[m.index - 1] === "!";
        const textEnd = embed ? m.index - 1 : m.index;
        if (textEnd > last) out.push({ type: "text", value: value.slice(last, textEnd) });
        out.push({ type: "wikiLink", target: m[1], embed });
        last = m.index + m[0].length;
      }
      if (last < value.length) out.push({ type: "text", value: value.slice(last) });
    } else {
      splitWikiLinks(child);
      out.push(child);
    }
  }
  node.children = out;
}
var remarkWikiLink = $remark2("remarkWikiLink", () => () => (tree) => splitWikiLinks(tree));
function drawWikiLink(raw, embed, { resolve, attachment, artifact }) {
  const { title, label } = parseWikiTarget(raw);
  const shown = label || raw;
  const own = { "data-wikilink": raw, ...embed ? { "data-embed": "true" } : {} };
  if (title.startsWith(ARTIFACT_EMBED)) {
    const card = artifact(title.slice(ARTIFACT_EMBED.length));
    if (embed && label === "preview") {
      return [
        "span",
        { ...own, class: card.missing ? "knowledge-artifact-preview knowledge-artifact-missing" : "knowledge-artifact-preview" },
        ["a", { href: card.missing ? "#" : card.href, class: "knowledge-artifact-preview-head" }, card.title],
        card.view ? ["iframe", { src: card.view, title: card.title, sandbox: "allow-scripts allow-popups allow-forms allow-modals allow-downloads", referrerpolicy: "no-referrer", loading: "lazy" }] : ["span", { class: "knowledge-artifact-preview-wait" }, card.note]
      ];
    }
    if (!embed) return ["a", { ...own, href: card.missing ? "#" : card.href, class: card.missing ? "knowledge-wikilink knowledge-wikilink-broken" : "knowledge-wikilink knowledge-artifact-link" }, card.title];
    return [
      "a",
      { ...own, href: card.missing ? "#" : card.href, class: card.missing ? "knowledge-artifact knowledge-artifact-missing" : "knowledge-artifact" },
      ["span", { class: "knowledge-artifact-title" }, card.title],
      ["span", { class: "knowledge-artifact-note" }, card.note]
    ];
  }
  if (isAttachmentName(title)) {
    const file = attachment(title);
    if (embed && isImageName(title)) {
      return file ? ["span", { ...own, class: "knowledge-embed" }, ["img", { src: file.href, alt: shown }]] : ["span", { ...own, class: "knowledge-embed knowledge-embed-broken" }, shown];
    }
    if (!file) return ["a", { ...own, href: "#", class: "knowledge-file knowledge-file-broken" }, ["span", { class: "knowledge-file-name" }, shown]];
    return [
      "a",
      { ...own, href: file.href, "data-attachment": title, class: "knowledge-file", ...file.inline ? { target: "_blank", rel: "noopener" } : { download: title } },
      ["span", { class: "knowledge-file-name" }, shown],
      ["span", { class: "knowledge-file-size" }, file.size]
    ];
  }
  const href = resolve(raw);
  return ["a", { ...own, href: href ?? "#", class: href ? "knowledge-wikilink" : "knowledge-wikilink knowledge-wikilink-broken" }, parseWikiTarget(raw).label || raw];
}
function wikiLinkNode(resolvers) {
  return $node2("wikiLink", () => ({
    group: "inline",
    inline: true,
    atom: true,
    attrs: { target: { default: "" }, embed: { default: false } },
    parseDOM: [{ tag: "[data-wikilink]", getAttrs: (dom) => ({ target: dom.getAttribute("data-wikilink") ?? "", embed: dom.hasAttribute("data-embed") }) }],
    toDOM: (node) => drawWikiLink(String(node.attrs.target), node.attrs.embed === true, resolvers.current),
    parseMarkdown: {
      match: (node) => node.type === "wikiLink",
      runner: (state, node, type) => {
        const md = node;
        state.addNode(type, { target: md.target ?? "", embed: md.embed === true });
      }
    },
    toMarkdown: {
      match: (node) => node.type.name === "wikiLink",
      runner: (state, node) => {
        state.addNode("wikiLink", void 0, void 0, { target: node.attrs.target, embed: node.attrs.embed });
      }
    }
  }));
}
function wikiLinkView(node, resolvers, views) {
  return $view2(node, () => (pmNode) => {
    const draw = () => DOMSerializer.renderSpec(document, drawWikiLink(String(pmNode.attrs.target), pmNode.attrs.embed === true, resolvers.current)).dom;
    const dom = draw();
    const redraw = () => {
      const fresh = draw();
      const frame = dom.querySelector("iframe");
      if (frame && frame.getAttribute("src") === fresh.querySelector("iframe")?.getAttribute("src")) {
        const head = fresh.querySelector(".knowledge-artifact-preview-head");
        if (head) dom.querySelector(".knowledge-artifact-preview-head")?.replaceWith(head);
        return;
      }
      const selected = dom.classList.contains("ProseMirror-selectednode");
      for (const attr of [...dom.attributes]) dom.removeAttribute(attr.name);
      for (const attr of [...fresh.attributes]) dom.setAttribute(attr.name, attr.value);
      if (selected) dom.classList.add("ProseMirror-selectednode");
      dom.replaceChildren(...fresh.childNodes);
    };
    views.add(redraw);
    return { dom, ignoreMutation: () => true, destroy: () => views.delete(redraw) };
  });
}
function linkTargets(doc) {
  const targets = /* @__PURE__ */ new Set();
  doc.descendants((node) => {
    if (node.type.name === "wikiLink") targets.add(String(node.attrs.target));
  });
  return [...targets];
}
var noArtifact = (id) => ({ href: "#", title: id, note: "", missing: true });
var noMember = () => null;
var KnowledgeEditor = forwardRef(function KnowledgeEditor2({ body, readOnly, resolve, attachment, onNavigate, onReady, onLinks, onFiles, onAttach, artifact = noArtifact, onArtifact, members = [], member = noMember, comments = [], activeComment = "", onCommentsPlaced, onCommentClick, onQuote, onComment, onCopyHeading, documents = [], headings, linkFor, onChange, className, label }, ref) {
  const t = useWords("editor");
  const root = useRef2(null);
  const changed = useRef2(onChange);
  useEffect2(() => {
    changed.current = onChange;
  });
  const editor = useRef2(null);
  const linkNode = useRef2(null);
  const views = useRef2(/* @__PURE__ */ new Set());
  const resolvers = useRef2({ resolve, attachment, artifact });
  const memberOf = useRef2(member);
  const marks = useRef2({ comments, active: activeComment });
  const placed = useRef2(onCommentsPlaced);
  const chooseArtifact = useRef2(onArtifact);
  const navigate = useRef2(onNavigate);
  const ready = useRef2(onReady);
  const links = useRef2(onLinks);
  const files = useRef2(onFiles);
  const attachFiles = useRef2(onAttach);
  const blockWords = () => ({
    kind: (kind) => {
      const known = knownCalloutKind(kind);
      return known ? t(`kinds.${known}`) : kind;
    },
    kindLabel: t("calloutKind"),
    fold: { none: t("foldNone"), open: t("foldOpen"), closed: t("foldClosed") },
    foldLabel: t("calloutFold"),
    toggle: t("toggleFold"),
    diagramError: t("diagramError")
  });
  const words2 = useRef2(blockWords());
  const hint = useRef2(t("placeholder"));
  useEffect2(() => {
    resolvers.current = { resolve, attachment, artifact };
    memberOf.current = member;
    placed.current = onCommentsPlaced;
    chooseArtifact.current = onArtifact;
    navigate.current = onNavigate;
    ready.current = onReady;
    links.current = onLinks;
    files.current = onFiles;
    attachFiles.current = onAttach;
    words2.current = blockWords();
    hint.current = t("placeholder");
  });
  const [format, setFormat] = useState3(null);
  const [linking, setLinking] = useState3(false);
  const [focused, setFocused] = useState3(false);
  const [handleHost, setHandleHost] = useState3(null);
  const placer = useRef2(null);
  const showingFormat = !!format;
  useEffect2(() => {
    if (!showingFormat) return;
    const follow = () => editor.current?.action((ctx) => {
      const open = findFormat(ctx.get(editorViewCtx4));
      setFormat((was) => JSON.stringify(was) === JSON.stringify(open) ? was : open);
    });
    window.addEventListener("scroll", follow, true);
    return () => window.removeEventListener("scroll", follow, true);
  }, [showingFormat]);
  const commented = useRef2(onComment);
  const copiedHeading = useRef2(onCopyHeading);
  const linkAddress = useRef2(linkFor);
  useEffect2(() => {
    commented.current = onComment;
    copiedHeading.current = onCopyHeading;
    linkAddress.current = linkFor;
  });
  const [slash, setSlash] = useState3(null);
  const [active, setActive] = useState3(0);
  const dismissed = useRef2(-1);
  const shownSlash = useRef2(null);
  const slashName = (id) => t(`slash.${id}`);
  const blocks = slash?.kind === "block" ? slashItems(slash.query, slashName, { attach: !!onAttach, artifact: !!onArtifact }) : [];
  const people = slash?.kind === "mention" ? mentionItems(slash.query, members) : [];
  const inDocument = slash?.kind === "link" ? headingQuery(slash.query) : null;
  const [headingList, setHeadingList] = useState3(null);
  const wantedTitle = inDocument?.title;
  useEffect2(() => {
    if (wantedTitle === void 0 || !headings) return;
    let live = true;
    void headings(wantedTitle).then((list) => live && setHeadingList({ title: wantedTitle, list }), () => live && setHeadingList({ title: wantedTitle, list: [] }));
    return () => {
      live = false;
    };
  }, [wantedTitle, headings]);
  const sections = inDocument && headingList?.title === inDocument.title ? headingList.list.filter((h) => h.toLocaleLowerCase().includes(inDocument.heading.trim().toLocaleLowerCase())).slice(0, 8) : [];
  const linked = slash?.kind === "link" && !inDocument ? linkItems(slash.query, documents) : [];
  const items = slash?.kind === "mention" ? people.map((m) => ({ key: m.id, label: m.name, detail: m.detail })) : slash?.kind === "link" ? inDocument ? sections.map((h) => ({ key: `#${h}`, label: h, detail: inDocument.title })) : linked.map((d) => ({ key: d.id, label: d.title, detail: d.detail })) : blocks.map((id) => ({ key: id, label: slashName(id) }));
  const menu = useRef2({ slash, items, active });
  const pick = (index) => {
    const open = menu.current.slash;
    if (!open) return;
    if (open.kind === "mention") {
      const chosen = people[index];
      if (chosen) editor.current?.action((ctx) => insertMention(ctx, open, chosen));
    } else if (open.kind === "link") {
      const target = inDocument ? sections[index] !== void 0 ? `${inDocument.title}#${sections[index]}` : "" : linked[index]?.title ?? "";
      const node = linkNode.current;
      if (target && node) {
        editor.current?.action((ctx) => {
          const view = ctx.get(editorViewCtx4);
          view.dispatch(view.state.tr.replaceWith(open.from, open.to, node.type(ctx).create({ target, embed: false })).scrollIntoView());
          view.focus();
        });
      }
    } else {
      const id = blocks[index];
      if (id) editor.current?.action((ctx) => runSlash(ctx, open, id, () => attachFiles.current?.(), () => chooseArtifact.current?.()));
    }
    setSlash(null);
  };
  const slashKeys = useRef2(() => false);
  const onSlashKey = (event) => {
    const { slash: open, items: shown, active: at } = menu.current;
    if (!open || event.isComposing) return false;
    if (event.key === "Escape") {
      dismissed.current = open.from;
      setSlash(null);
      return true;
    }
    if (shown.length === 0) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((at + step + shown.length) % shown.length);
      return true;
    }
    if (event.key === "Enter" || event.key === "Tab") {
      pick(Math.min(at, shown.length - 1));
      return true;
    }
    return false;
  };
  useEffect2(() => {
    menu.current = { slash, items, active };
    slashKeys.current = onSlashKey;
  });
  useImperativeHandle(ref, () => ({
    markdown: () => editor.current?.action(getMarkdown()) ?? body,
    insert: (target, embed) => {
      const node = linkNode.current;
      editor.current?.action((ctx) => {
        if (!node) return;
        const view = ctx.get(editorViewCtx4);
        view.dispatch(view.state.tr.replaceSelectionWith(node.type(ctx).create({ target, embed }), false).scrollIntoView());
        view.focus();
      });
    },
    redraw: () => {
      resolvers.current = { resolve, attachment, artifact };
      for (const draw of views.current) draw();
    }
  }), [body, resolve, attachment, artifact]);
  const commentKey = `${activeComment}
${comments.map((c) => `${c.id}	${c.quote}`).join("\n")}`;
  useEffect2(() => {
    marks.current = { comments, active: activeComment };
    editor.current?.action((ctx) => refreshComments(ctx.get(editorViewCtx4)));
  }, [commentKey]);
  const quoted = useRef2(onQuote);
  useEffect2(() => {
    quoted.current = onQuote;
  });
  useEffect2(() => {
    const host = root.current;
    if (!host || !onQuote) return;
    const selected = () => quoted.current?.(selectedQuote(host));
    document.addEventListener("selectionchange", selected);
    return () => document.removeEventListener("selectionchange", selected);
  }, [onQuote]);
  useEffect2(() => {
    const host = root.current;
    if (!host) return;
    let live = true;
    const wikiLink = wikiLinkNode(resolvers);
    linkNode.current = wikiLink;
    const typedLink = $inputRule2((ctx) => new InputRule2(/(!?)\[\[([^[\]\n]+)\]\]$/, (state, match, start, end) => state.tr.replaceWith(start, end, wikiLink.type(ctx).create({ target: match[2], embed: match[1] === "!" }))));
    let reported = "";
    const report = (doc) => {
      const targets = linkTargets(doc);
      const key2 = targets.join("\n");
      if (key2 === reported && reported !== "") return;
      reported = key2;
      links.current?.(targets);
    };
    const watchLinks = $prose4(() => new Plugin4({
      view: (view) => {
        report(view.state.doc);
        return {
          update: (next, prev) => {
            if (next.state.doc === prev.doc) return;
            report(next.state.doc);
            changed.current?.();
          }
        };
      }
    }));
    const reportSlash = (found) => {
      if (!live) return;
      let open = found;
      if (open && open.from === dismissed.current) open = null;
      else if (!open) dismissed.current = -1;
      const was = shownSlash.current;
      if (was === open || was && open && was.from === open.from && was.to === open.to && was.query === open.query && was.left === open.left && was.top === open.top) return;
      if (!open || !was || was.from !== open.from || was.query !== open.query) setActive(0);
      shownSlash.current = open;
      setSlash(open);
    };
    const reportFormat = (open) => {
      if (!live) return;
      setFormat((was) => JSON.stringify(was) === JSON.stringify(open) ? was : open);
      if (!open) setLinking(false);
    };
    const handle = readOnly ? null : document.createElement("div");
    if (handle) handle.className = "knowledge-block-handle";
    setHandleHost(handle);
    const emptyLine = $prose4(() => new Plugin4({
      props: {
        decorations: (state) => {
          const { $from, empty } = state.selection;
          const line = $from.parent;
          if (readOnly || !empty || line.type.name !== "paragraph" || line.content.size > 0) return null;
          return DecorationSet2.create(state.doc, [Decoration2.node($from.before(), $from.after(), { class: "knowledge-empty-line", "data-hint": hint.current })]);
        }
      }
    }));
    const made = Editor.make().config((ctx) => {
      ctx.set(rootCtx, host);
      ctx.set(defaultValueCtx, body);
      ctx.set(headingIdGenerator.key, (node) => headingSlug(node.textContent));
      if (handle) {
        ctx.set(block.key, {
          view: () => {
            const provider = new BlockProvider({
              ctx,
              content: handle,
              getOffset: () => 6,
              getPosition: ({ active: active2, editorDom }) => {
                const block2 = active2.el.getBoundingClientRect();
                const left = editorDom.getBoundingClientRect().left;
                const line = Math.min(block2.height, parseFloat(getComputedStyle(active2.el).lineHeight) || block2.height);
                return { x: left, y: block2.top, left, top: block2.top, right: left, bottom: block2.top + line, width: 0, height: line };
              }
            });
            placer.current = provider;
            provider.update();
            return {
              update: provider.update,
              destroy: () => {
                provider.destroy();
                if (placer.current === provider) placer.current = null;
              }
            };
          }
        });
      }
      ctx.update(editorViewOptionsCtx, (options) => ({
        ...options,
        editable: () => !readOnly,
        attributes: { class: "knowledge-document", ...label ? { "aria-label": label } : {} },
        handlePaste: (view, event) => {
          const text = event.clipboardData?.getData("text/plain").trim() ?? "";
          const link = !readOnly && /^https?:\/\/\S+$/.test(text) ? linkAddress.current?.(text) : null;
          if (link) {
            event.preventDefault();
            view.dispatch(view.state.tr.replaceSelectionWith(wikiLink.type(ctx).create(link), false).scrollIntoView());
            return true;
          }
          const pasted = [...event.clipboardData?.files ?? []];
          if (readOnly || pasted.length === 0 || !files.current) return false;
          event.preventDefault();
          files.current(pasted, true);
          return true;
        },
        handleDrop: (view, event, _slice, moved) => {
          const dropped = [...event.dataTransfer?.files ?? []];
          if (readOnly || moved || dropped.length === 0 || !files.current) return false;
          event.preventDefault();
          const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
          if (at) view.dispatch(view.state.tr.setSelection(TextSelection4.create(view.state.doc, at.pos)));
          files.current(dropped, false);
          return true;
        }
      }));
      ctx.update(remarkStringifyOptionsCtx, (options) => ({
        ...options,
        bullet: "-",
        handlers: {
          ...options.handlers,
          wikiLink: (node) => `${node.embed ? "!" : ""}[[${node.target ?? ""}]]`,
          callout: stringifyCallout,
          mention: stringifyMention
        }
      }));
    }).use(commonmark).use(gfm).use(history).use(remarkCallout).use(remarkMention).use(mentionNode).use(mentionView(memberOf)).use(commentsPlugin(marks, placed)).use(calloutTitleNode).use(calloutNode).use(calloutView(words2)).use(calloutInputRule).use(codeBlockView(words2)).use(slashPlugin(reportSlash, slashKeys)).use(formatPlugin(reportFormat, () => setLinking(true))).use(handle ? block : []).use(emptyLine).use(remarkWikiLink).use(wikiLink).use(wikiLinkView(wikiLink, resolvers, views.current)).use(typedLink).use(watchLinks);
    void made.create().then((created) => {
      if (!live) {
        void created.destroy();
        return;
      }
      editor.current = created;
      ready.current?.(created.action(getMarkdown()));
    });
    return () => {
      live = false;
      shownSlash.current = null;
      setSlash(null);
      const current = editor.current;
      editor.current = null;
      if (current) void current.destroy();
    };
  }, [body, readOnly, label]);
  function click(event) {
    const task = readOnly ? null : event.target.closest('li[data-item-type="task"]');
    if (task && event.clientX < task.getBoundingClientRect().left) {
      editor.current?.action((ctx) => {
        const view = ctx.get(editorViewCtx4);
        const $pos = view.state.doc.resolve(view.posAtDOM(task, 0));
        for (let depth = $pos.depth; depth > 0; depth--) {
          const node = $pos.node(depth);
          if (typeof node.attrs.checked !== "boolean") continue;
          view.dispatch(view.state.tr.setNodeMarkup($pos.before(depth), void 0, { ...node.attrs, checked: !node.attrs.checked }));
          return;
        }
      });
      return;
    }
    const mark = event.target.closest("[data-comment]");
    if (mark && readOnly) onCommentClick?.(mark.getAttribute("data-comment") ?? "");
    const link = event.target.closest("a[href]");
    if (!link || !readOnly) {
      if (link) event.preventDefault();
      return;
    }
    const href = link.getAttribute("href") ?? "";
    if (link.hasAttribute("data-attachment")) return;
    if (link.hasAttribute("data-wikilink")) {
      event.preventDefault();
      if (href !== "#") navigate.current(href);
    } else if (/^https?:/i.test(href)) {
      event.preventDefault();
      window.open(href, "_blank", "noopener,noreferrer");
    }
  }
  return /* @__PURE__ */ jsxs4(Fragment2, { children: [
    /* @__PURE__ */ jsx5(
      "div",
      {
        ref: root,
        onClick: click,
        onFocus: () => setFocused(true),
        onBlur: (e) => setFocused(!!e.relatedTarget?.closest("[data-format-bar]")),
        className: cn("knowledge-editor", !readOnly && "knowledge-editing knowledge-tasks-tick", className)
      }
    ),
    handleHost && createPortal(
      /* @__PURE__ */ jsx5(BlockHandle, { provider: placer, run: (edit) => editor.current?.action(edit), onCopyLink: (id) => copiedHeading.current?.(id) }),
      handleHost
    ),
    format && !slash && (focused || linking) && /* @__PURE__ */ jsx5(
      FormatBar,
      {
        open: format,
        run: (edit) => editor.current?.action(edit),
        linking,
        onLinking: setLinking,
        onComment: onComment && (() => {
          const quote = root.current ? selectedQuote(root.current) : null;
          if (quote) commented.current?.(quote);
        })
      }
    ),
    slash && /* @__PURE__ */ jsx5(
      SlashMenu,
      {
        label: t(`${slash.kind === "block" ? "slash" : slash.kind}.label`),
        empty: t(`${slash.kind === "block" ? "slash" : slash.kind}.empty`),
        items,
        active,
        top: slash.top,
        left: slash.left,
        onPick: pick,
        onHover: setActive
      }
    )
  ] });
});

// ../../node_modules/.pnpm/diff@9.0.0/node_modules/diff/libesm/diff/base.js
var Diff = class {
  diff(oldStr, newStr, options = {}) {
    let callback;
    if (typeof options === "function") {
      callback = options;
      options = {};
    } else if ("callback" in options) {
      callback = options.callback;
    }
    const oldString = this.castInput(oldStr, options);
    const newString = this.castInput(newStr, options);
    const oldTokens = this.removeEmpty(this.tokenize(oldString, options));
    const newTokens = this.removeEmpty(this.tokenize(newString, options));
    return this.diffWithOptionsObj(oldTokens, newTokens, options, callback);
  }
  diffWithOptionsObj(oldTokens, newTokens, options, callback) {
    var _a;
    const done = (value) => {
      value = this.postProcess(value, options);
      if (callback) {
        setTimeout(function() {
          callback(value);
        }, 0);
        return void 0;
      } else {
        return value;
      }
    };
    const newLen = newTokens.length, oldLen = oldTokens.length;
    let editLength = 1;
    let maxEditLength = newLen + oldLen;
    if (options.maxEditLength != null) {
      maxEditLength = Math.min(maxEditLength, options.maxEditLength);
    }
    const maxExecutionTime = (_a = options.timeout) !== null && _a !== void 0 ? _a : Infinity;
    const abortAfterTimestamp = Date.now() + maxExecutionTime;
    const bestPath = [{ oldPos: -1, lastComponent: void 0 }];
    let newPos = this.extractCommon(bestPath[0], newTokens, oldTokens, 0, options);
    if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
      return done(this.buildValues(bestPath[0].lastComponent, newTokens, oldTokens));
    }
    let minDiagonalToConsider = -Infinity, maxDiagonalToConsider = Infinity;
    const execEditLength = () => {
      for (let diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
        let basePath;
        const removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
        if (removePath) {
          bestPath[diagonalPath - 1] = void 0;
        }
        let canAdd = false;
        if (addPath) {
          const addPathNewPos = addPath.oldPos - diagonalPath;
          canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
        }
        const canRemove = removePath && removePath.oldPos + 1 < oldLen;
        if (!canAdd && !canRemove) {
          bestPath[diagonalPath] = void 0;
          continue;
        }
        if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) {
          basePath = this.addToPath(addPath, true, false, 0, options);
        } else {
          basePath = this.addToPath(removePath, false, true, 1, options);
        }
        newPos = this.extractCommon(basePath, newTokens, oldTokens, diagonalPath, options);
        if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
          return done(this.buildValues(basePath.lastComponent, newTokens, oldTokens)) || true;
        } else {
          bestPath[diagonalPath] = basePath;
          if (basePath.oldPos + 1 >= oldLen) {
            maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
          }
          if (newPos + 1 >= newLen) {
            minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
          }
        }
      }
      editLength++;
    };
    if (callback) {
      (function exec() {
        setTimeout(function() {
          if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) {
            return callback(void 0);
          }
          if (!execEditLength()) {
            exec();
          }
        }, 0);
      })();
    } else {
      while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
        const ret = execEditLength();
        if (ret) {
          return ret;
        }
      }
    }
  }
  addToPath(path, added, removed, oldPosInc, options) {
    const last = path.lastComponent;
    if (last && !options.oneChangePerToken && last.added === added && last.removed === removed) {
      return {
        oldPos: path.oldPos + oldPosInc,
        lastComponent: { count: last.count + 1, added, removed, previousComponent: last.previousComponent }
      };
    } else {
      return {
        oldPos: path.oldPos + oldPosInc,
        lastComponent: { count: 1, added, removed, previousComponent: last }
      };
    }
  }
  extractCommon(basePath, newTokens, oldTokens, diagonalPath, options) {
    const newLen = newTokens.length, oldLen = oldTokens.length;
    let oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
    while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldTokens[oldPos + 1], newTokens[newPos + 1], options)) {
      newPos++;
      oldPos++;
      commonCount++;
      if (options.oneChangePerToken) {
        basePath.lastComponent = { count: 1, previousComponent: basePath.lastComponent, added: false, removed: false };
      }
    }
    if (commonCount && !options.oneChangePerToken) {
      basePath.lastComponent = { count: commonCount, previousComponent: basePath.lastComponent, added: false, removed: false };
    }
    basePath.oldPos = oldPos;
    return newPos;
  }
  equals(left, right, options) {
    if (options.comparator) {
      return options.comparator(left, right);
    } else {
      return left === right || !!options.ignoreCase && left.toLowerCase() === right.toLowerCase();
    }
  }
  removeEmpty(array) {
    const ret = [];
    for (let i = 0; i < array.length; i++) {
      if (array[i]) {
        ret.push(array[i]);
      }
    }
    return ret;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  castInput(value, options) {
    return value;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  tokenize(value, options) {
    return Array.from(value);
  }
  join(chars) {
    return chars.join("");
  }
  postProcess(changeObjects, options) {
    return changeObjects;
  }
  get useLongestToken() {
    return false;
  }
  buildValues(lastComponent, newTokens, oldTokens) {
    const components = [];
    let nextComponent;
    while (lastComponent) {
      components.push(lastComponent);
      nextComponent = lastComponent.previousComponent;
      delete lastComponent.previousComponent;
      lastComponent = nextComponent;
    }
    components.reverse();
    const componentLen = components.length;
    let componentPos = 0, newPos = 0, oldPos = 0;
    for (; componentPos < componentLen; componentPos++) {
      const component = components[componentPos];
      if (!component.removed) {
        if (!component.added && this.useLongestToken) {
          let value = newTokens.slice(newPos, newPos + component.count);
          value = value.map(function(value2, i) {
            const oldValue = oldTokens[oldPos + i];
            return oldValue.length > value2.length ? oldValue : value2;
          });
          component.value = this.join(value);
        } else {
          component.value = this.join(newTokens.slice(newPos, newPos + component.count));
        }
        newPos += component.count;
        if (!component.added) {
          oldPos += component.count;
        }
      } else {
        component.value = this.join(oldTokens.slice(oldPos, oldPos + component.count));
        oldPos += component.count;
      }
    }
    return components;
  }
};

// ../../node_modules/.pnpm/diff@9.0.0/node_modules/diff/libesm/diff/line.js
var LineDiff = class extends Diff {
  constructor() {
    super(...arguments);
    this.tokenize = tokenize;
  }
  equals(left, right, options) {
    if (options.ignoreWhitespace) {
      if (!options.newlineIsToken || !left.includes("\n")) {
        left = left.trim();
      }
      if (!options.newlineIsToken || !right.includes("\n")) {
        right = right.trim();
      }
    } else if (options.ignoreNewlineAtEof && !options.newlineIsToken) {
      if (left.endsWith("\n")) {
        left = left.slice(0, -1);
      }
      if (right.endsWith("\n")) {
        right = right.slice(0, -1);
      }
    }
    return super.equals(left, right, options);
  }
};
var lineDiff = new LineDiff();
function diffLines(oldStr, newStr, options) {
  return lineDiff.diff(oldStr, newStr, options);
}
function tokenize(value, options) {
  if (options.stripTrailingCr) {
    value = value.replace(/\r\n/g, "\n");
  }
  const retLines = [], linesAndNewlines = value.split(/(\n|\r\n)/);
  if (!linesAndNewlines[linesAndNewlines.length - 1]) {
    linesAndNewlines.pop();
  }
  for (let i = 0; i < linesAndNewlines.length; i++) {
    const line = linesAndNewlines[i];
    if (i % 2 && !options.newlineIsToken) {
      retLines[retLines.length - 1] += line;
    } else {
      retLines.push(line);
    }
  }
  return retLines;
}

// ../../node_modules/.pnpm/diff@9.0.0/node_modules/diff/libesm/diff/array.js
var ArrayDiff = class extends Diff {
  tokenize(value) {
    return value.slice();
  }
  join(value) {
    return value;
  }
  removeEmpty(value) {
    return value;
  }
};
var arrayDiff = new ArrayDiff();
function diffArrays(oldArr, newArr, options) {
  return arrayDiff.diff(oldArr, newArr, options);
}

// ../shared/src/knowledge-diff.ts
var lines = (value) => {
  const out = value.split("\n");
  if (out[out.length - 1] === "") out.pop();
  return out;
};
function diffText(before, after) {
  const out = [];
  let a = 1;
  let b = 1;
  for (const change of diffLines(before, after)) {
    for (const text of lines(change.value)) {
      if (change.added) out.push({ kind: "added", text, after: b++ });
      else if (change.removed) out.push({ kind: "removed", text, before: a++ });
      else out.push({ kind: "same", text, before: a++, after: b++ });
    }
  }
  return out;
}
function foldDiff(all, context = 3) {
  if (!all.some((l) => l.kind !== "same")) return [];
  const near = all.map(() => false);
  all.forEach((line, i) => {
    if (line.kind === "same") return;
    for (let j = Math.max(0, i - context); j <= Math.min(all.length - 1, i + context); j++) near[j] = true;
  });
  const out = [];
  let hidden = 0;
  all.forEach((line, i) => {
    if (near[i]) {
      if (hidden) out.push({ kind: "gap", lines: hidden });
      hidden = 0;
      out.push(line);
    } else hidden++;
  });
  if (hidden) out.push({ kind: "gap", lines: hidden });
  return out;
}
function diffStats(all) {
  return { added: all.filter((l) => l.kind === "added").length, removed: all.filter((l) => l.kind === "removed").length };
}
var words = (text) => text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[\p{L}\p{N}_]+|\s+|./gsu) ?? [];
function diffWords(before, after) {
  const out = [];
  for (const change of diffArrays(words(before), words(after))) {
    const kind = change.added ? "added" : change.removed ? "removed" : "same";
    const text = change.value.join("");
    const last = out[out.length - 1];
    if (last?.kind === kind) last.text += text;
    else if (text) out.push({ kind, text });
  }
  return out;
}
function diffInline(before, after, context = 2) {
  const all = diffText(before, after);
  if (!all.some((l) => l.kind !== "same")) return [];
  const lines2 = [];
  for (let i = 0; i < all.length; ) {
    if (all[i].kind === "same") {
      lines2.push({ kind: "same", text: all[i++].text });
      continue;
    }
    const removed = [];
    const added = [];
    for (; i < all.length && all[i].kind !== "same"; i++) (all[i].kind === "removed" ? removed : added).push(all[i].text);
    const paired = Math.min(removed.length, added.length);
    for (let j = 0; j < paired; j++) lines2.push({ kind: "changed", parts: diffWords(removed[j], added[j]) });
    for (const text of removed.slice(paired)) lines2.push({ kind: "removed", text });
    for (const text of added.slice(paired)) lines2.push({ kind: "added", text });
  }
  const near = lines2.map(() => false);
  lines2.forEach((line, i) => {
    if (line.kind === "same") return;
    for (let j = Math.max(0, i - context); j <= Math.min(lines2.length - 1, i + context); j++) near[j] = true;
  });
  const out = [];
  let hidden = 0;
  lines2.forEach((line, i) => {
    if (near[i]) {
      if (hidden) out.push({ kind: "gap", lines: hidden });
      hidden = 0;
      out.push(line);
    } else hidden++;
  });
  if (hidden) out.push({ kind: "gap", lines: hidden });
  return out;
}

// src/diff.tsx
import { jsx as jsx6, jsxs as jsxs5 } from "react/jsx-runtime";
function KnowledgeDiff({ before, after, beforeLabel, afterLabel }) {
  const t = useWords("diff");
  const all = diffText(before, after);
  const rows = foldDiff(all);
  const stats = diffStats(all);
  return /* @__PURE__ */ jsxs5("div", { className: "flex min-w-0 flex-col gap-2", children: [
    /* @__PURE__ */ jsxs5("p", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
      /* @__PURE__ */ jsx6("span", { children: t("between", { before: beforeLabel, after: afterLabel }) }),
      rows.length > 0 && /* @__PURE__ */ jsx6("span", { children: t("stats", stats) })
    ] }),
    rows.length === 0 ? /* @__PURE__ */ jsx6("p", { className: "rounded-lg border p-4 text-sm text-muted-foreground", children: t("none") }) : /* @__PURE__ */ jsx6("div", { className: "overflow-x-auto rounded-lg border font-mono text-xs leading-5", children: /* @__PURE__ */ jsx6("table", { className: "w-full border-collapse", children: /* @__PURE__ */ jsx6("tbody", { children: rows.map(
      (row, i) => row.kind === "gap" ? /* @__PURE__ */ jsx6("tr", { className: "bg-muted text-muted-foreground", children: /* @__PURE__ */ jsx6("td", { colSpan: 4, className: "px-3 py-1 font-sans", children: t("hidden", { n: row.lines }) }) }, i) : /* @__PURE__ */ jsxs5("tr", { className: cn(row.kind === "added" && "bg-success/10", row.kind === "removed" && "bg-destructive/10"), children: [
        /* @__PURE__ */ jsx6("td", { className: "w-10 px-2 text-right text-muted-foreground select-none", children: row.before ?? "" }),
        /* @__PURE__ */ jsx6("td", { className: "w-10 px-2 text-right text-muted-foreground select-none", children: row.after ?? "" }),
        /* @__PURE__ */ jsx6("td", { className: "w-5 text-center text-muted-foreground select-none", "aria-hidden": true, children: row.kind === "added" ? "+" : row.kind === "removed" ? "\u2212" : "" }),
        /* @__PURE__ */ jsxs5("td", { className: cn("pr-3 whitespace-pre-wrap [overflow-wrap:anywhere]", row.kind === "removed" && "line-through decoration-muted-foreground/40"), children: [
          /* @__PURE__ */ jsx6("span", { className: "sr-only", children: row.kind === "added" ? t("added") : row.kind === "removed" ? t("removed") : "" }),
          row.text || " "
        ] })
      ] }, i)
    ) }) }) })
  ] });
}
var removedText = "rounded-sm bg-destructive/10 text-destructive line-through decoration-destructive/60";
var addedText = "rounded-sm bg-success/10 no-underline shadow-[inset_0_-1.5px_0_var(--color-success)]";
function KnowledgeInlineDiff({ before, after }) {
  const t = useWords("diff");
  const rows = diffInline(before, after);
  if (rows.length === 0) return /* @__PURE__ */ jsx6("p", { className: "rounded-lg border p-4 text-sm text-muted-foreground", children: t("none") });
  return /* @__PURE__ */ jsx6("div", { className: "flex min-w-0 flex-col gap-1.5 text-[15px] leading-7", children: rows.map(
    (row, i) => row.kind === "gap" ? /* @__PURE__ */ jsx6("p", { className: "border-l-[3px] border-transparent pl-4 text-xs text-muted-foreground", children: t("hidden", { n: row.lines }) }, i) : /* @__PURE__ */ jsx6("p", { className: cn("min-h-4 border-l-[3px] pl-4 whitespace-pre-wrap [overflow-wrap:anywhere]", row.kind === "same" ? "border-transparent text-muted-foreground" : "border-brand"), children: row.kind === "changed" ? row.parts.map(
      (part, j) => part.kind === "same" ? /* @__PURE__ */ jsx6("span", { children: part.text }, j) : part.kind === "added" ? /* @__PURE__ */ jsxs5("ins", { className: addedText, children: [
        /* @__PURE__ */ jsx6("span", { className: "sr-only", children: t("added") }),
        part.text
      ] }, j) : /* @__PURE__ */ jsxs5("del", { className: removedText, children: [
        /* @__PURE__ */ jsx6("span", { className: "sr-only", children: t("removed") }),
        part.text
      ] }, j)
    ) : row.kind === "added" ? /* @__PURE__ */ jsxs5("ins", { className: addedText, children: [
      /* @__PURE__ */ jsx6("span", { className: "sr-only", children: t("added") }),
      row.text
    ] }) : row.kind === "removed" ? /* @__PURE__ */ jsxs5("del", { className: removedText, children: [
      /* @__PURE__ */ jsx6("span", { className: "sr-only", children: t("removed") }),
      row.text
    ] }) : row.text }, i)
  ) });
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
    const document2 = space.documents.find((d) => d.id === documentId);
    if (document2) return { space, document: document2 };
  }
  return null;
}
function resolveWikiLink(tree, raw, from) {
  const target = parseWikiTarget(raw);
  const anchor = target.heading ? headingSlug(target.heading) : "";
  if (!target.title) return target.heading ? { documentId: from.documentId, anchor, label: target.label } : null;
  const all = tree.spaces.flatMap((space) => space.documents.map((document2) => ({ space, document: document2 })));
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
  KnowledgeDiff,
  KnowledgeEditor,
  KnowledgeInlineDiff,
  KnowledgeUIProvider,
  MAX_ATTACHMENT,
  attachmentNameOf,
  attachmentNamesIn,
  configureKnowledgeUI,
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
