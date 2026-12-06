// src/words.ts
import { createContext, createElement, useContext, useMemo } from "react";
import { createFormatter, createTranslator } from "use-intl";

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
  },
  top: {
    addIcon: "Add an icon",
    addCover: "Add a cover",
    changeIcon: "Change the icon",
    changeCover: "Change the cover",
    removeIcon: "Remove the icon",
    removeCover: "Remove the cover",
    covers: "Covers",
    icons: "Icons",
    upload: "Upload an image",
    typeIcon: "Or type an emoji, then Enter",
    icon: {
      page: "Page",
      handbook: "Handbook",
      checklist: "Checklist",
      decision: "Decision",
      roadmap: "Roadmap",
      meeting: "Meeting notes",
      faq: "Questions",
      policy: "Policy",
      onboarding: "Onboarding",
      release: "Release",
      incident: "Incident",
      research: "Research",
      idea: "Idea",
      glossary: "Glossary",
      metrics: "Metrics",
      process: "Process",
      architecture: "Architecture",
      customer: "Customers",
      contract: "Contract",
      schedule: "Schedule",
      archive: "Archive",
      launch: "Launch",
      team: "Team",
      strategy: "Strategy"
    },
    cover: {
      tide: "Tide",
      dawn: "Dawn",
      grove: "Grove",
      harbor: "Harbor",
      aurora: "Aurora",
      paper: "Paper"
    }
  },
  properties: {
    title: "Properties",
    owner: "Owner",
    noOwner: "No owner",
    status: "Status",
    statusPlaceholder: "Draft, current, outdated\u2026",
    tags: "Tags",
    tagsHint: "Separate with commas",
    summary: "Summary",
    summaryPlaceholder: "One line an agent reads before the text",
    unreadable: "This document's front matter is not a list of properties, so it is kept exactly as written.",
    add: "Add a property",
    statusEmpty: "No status",
    tagsEmpty: "No tags"
  },
  table: {
    title: "Title",
    updated: "Updated",
    note: "Each document directly in this folder, with the properties its front matter gives.",
    filter: "Filter",
    anyStatus: "Any status",
    anyTag: "Any tag",
    empty: "This folder holds no documents.",
    noMatch: "No document matches."
  },
  outline: {
    label: "On this page"
  },
  starter: {
    title: "Start this space",
    note: "Every document here is read by the agents of everyone who can read the space, and cited when they answer. Start with what people ask most. Pick a shape for the first document: it opens ready to write in, with a guide to the space beside it.",
    blank: "Blank document",
    blankTitle: "Untitled",
    guideNote: "Either way, a short guide to the space is added too; delete it whenever you like.",
    guide: {
      title: "How to use this space",
      body: "# How to use this space\n\n{space} keeps what the team knows on one subject. Everyone who can read it, and their agents, read the same documents.\n\n## Write\n\n- Click into the text and write; each pause of a minute, or leaving the page, saves a version (Ctrl+S saves at once).\n- Type `/` for headings, lists, tables, callouts and diagrams.\n- Set an owner, a status and tags under the title, so everyone knows who keeps it true.\n\n## Link\n\n- Write `[[Another document]]` to link to it; that document then lists this one among those linking to it.\n- Write `[[Another document#A heading]]` to link to one of its sections.\n\n## Work together\n\n- Type `@` to mention a teammate; they find it under Mentions.\n- Select words to comment on them; the thread sits beside the text.\n- Someone who can read but not edit can still press **Edit**: their save becomes a suggested change for an editor to accept.\n\n## Agents\n\nYour agent reads a synced copy of every space you can read and cites the document and heading its answer comes from. When this space saves changes directly, an editor's agent saves its change at once and the space's owner is told and can undo it; otherwise it suggests a change for an editor to accept.\n"
    },
    shapes: {
      faq: {
        name: "Common questions",
        about: "One question per document: the answer, the exceptions and who to ask.",
        title: "Common question",
        body: "---\nstatus: draft\ntags: [faq]\nsummary: \n---\n\n# Common question\n\n## Question\n\nThe question as people ask it.\n\n## Answer\n\nThe short answer first, then the detail.\n\n## Exceptions\n\n- When the answer differs, and why.\n\n## Who to ask\n\nMention the person who keeps this true with `@`.\n"
      },
      handbook: {
        name: "Team handbook",
        about: "Who we are, how we work, our tools and the first week.",
        title: "Team handbook",
        body: "---\nstatus: draft\ntags: [handbook]\nsummary: \n---\n\n# Team handbook\n\n## Who we are\n\nWhat the team does and for whom.\n\n## How we work\n\n- Where decisions are made and written down.\n- How work is planned, reviewed and shipped.\n\n## Tools and accounts\n\n| Tool | What for | Who grants access |\n| --- | --- | --- |\n|  |  |  |\n\n## The first week\n\n- [ ] Day one: accounts and a first task.\n- [ ] By Friday: ship something small.\n"
      },
      decision: {
        name: "Decision record",
        about: "One document per decision: the context, the choice and what was given up.",
        title: "Decision record",
        body: "---\nstatus: draft\ntags: [decision]\nsummary: \n---\n\n# Decision record\n\n## Context\n\nWhat forced a choice, and when.\n\n## Decision\n\nWhat we chose, in one sentence.\n\n## Options we gave up\n\n- An option, and why not.\n\n## Consequences\n\nWhat this costs, and what it rules out.\n"
      },
      checklist: {
        name: "Process and checklist",
        about: "A release, a launch or an on-call shift, one step per line to tick off.",
        title: "Process checklist",
        body: "---\nstatus: draft\ntags: [process]\nsummary: \n---\n\n# Process checklist\n\n## When to use it\n\nThe moment this process starts.\n\n## Steps\n\n- [ ] The first step.\n- [ ] The next step.\n\n## If something goes wrong\n\n> [!warning]\n> How to stop safely, and who to call.\n"
      }
    }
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
  },
  top: {
    addIcon: "\u6DFB\u52A0\u56FE\u6807",
    addCover: "\u6DFB\u52A0\u5C01\u9762",
    changeIcon: "\u66F4\u6362\u56FE\u6807",
    changeCover: "\u66F4\u6362\u5C01\u9762",
    removeIcon: "\u79FB\u9664\u56FE\u6807",
    removeCover: "\u79FB\u9664\u5C01\u9762",
    covers: "\u5C01\u9762",
    icons: "\u56FE\u6807",
    upload: "\u4E0A\u4F20\u56FE\u7247",
    typeIcon: "\u6216\u8F93\u5165\u4E00\u4E2A\u8868\u60C5\uFF0C\u6309\u56DE\u8F66",
    icon: {
      page: "\u9875\u9762",
      handbook: "\u624B\u518C",
      checklist: "\u6E05\u5355",
      decision: "\u51B3\u7B56",
      roadmap: "\u8DEF\u7EBF\u56FE",
      meeting: "\u4F1A\u8BAE\u7EAA\u8981",
      faq: "\u95EE\u7B54",
      policy: "\u5236\u5EA6",
      onboarding: "\u5165\u804C",
      release: "\u53D1\u5E03",
      incident: "\u6545\u969C",
      research: "\u7814\u7A76",
      idea: "\u60F3\u6CD5",
      glossary: "\u672F\u8BED\u8868",
      metrics: "\u6307\u6807",
      process: "\u6D41\u7A0B",
      architecture: "\u67B6\u6784",
      customer: "\u5BA2\u6237",
      contract: "\u5408\u540C",
      schedule: "\u65E5\u7A0B",
      archive: "\u5F52\u6863",
      launch: "\u4E0A\u7EBF",
      team: "\u56E2\u961F",
      strategy: "\u6218\u7565"
    },
    cover: {
      tide: "\u6F6E\u6C50",
      dawn: "\u7834\u6653",
      grove: "\u6797\u95F4",
      harbor: "\u6E2F\u6E7E",
      aurora: "\u6781\u5149",
      paper: "\u7EB8\u9762"
    }
  },
  properties: {
    title: "\u5C5E\u6027",
    owner: "\u8D1F\u8D23\u4EBA",
    noOwner: "\u65E0\u8D1F\u8D23\u4EBA",
    status: "\u72B6\u6001",
    statusPlaceholder: "\u8349\u7A3F\u3001\u751F\u6548\u3001\u5DF2\u8FC7\u65F6\u2026\u2026",
    tags: "\u6807\u7B7E",
    tagsHint: "\u7528\u9017\u53F7\u5206\u9694",
    summary: "\u6458\u8981",
    summaryPlaceholder: "\u667A\u80FD\u4F53\u8BFB\u6B63\u6587\u524D\u5148\u8BFB\u7684\u4E00\u53E5\u8BDD",
    unreadable: "\u6B64\u6587\u6863\u7684\u524D\u7F6E\u4FE1\u606F\u4E0D\u662F\u5C5E\u6027\u5217\u8868\uFF0C\u5C06\u6309\u539F\u6837\u4FDD\u7559\u3002",
    add: "\u6DFB\u52A0\u5C5E\u6027",
    statusEmpty: "\u672A\u8BBE\u7F6E\u72B6\u6001",
    tagsEmpty: "\u672A\u8BBE\u7F6E\u6807\u7B7E"
  },
  table: {
    title: "\u6807\u9898",
    updated: "\u66F4\u65B0\u65F6\u95F4",
    note: "\u6B64\u6587\u4EF6\u5939\u4E2D\u7684\u6BCF\u7BC7\u6587\u6863\u53CA\u5176\u524D\u7F6E\u4FE1\u606F\u4E2D\u7684\u5C5E\u6027\u3002",
    filter: "\u7B5B\u9009",
    anyStatus: "\u5168\u90E8\u72B6\u6001",
    anyTag: "\u5168\u90E8\u6807\u7B7E",
    empty: "\u6B64\u6587\u4EF6\u5939\u4E2D\u6CA1\u6709\u6587\u6863\u3002",
    noMatch: "\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863\u3002"
  },
  outline: {
    label: "\u672C\u6587"
  },
  starter: {
    title: "\u4ECE\u8FD9\u91CC\u5F00\u59CB",
    note: "\u8FD9\u91CC\u7684\u6BCF\u7BC7\u6587\u6863\uFF0C\u80FD\u8BFB\u8FD9\u4E2A\u7A7A\u95F4\u7684\u6210\u5458\u7684\u667A\u80FD\u4F53\u90FD\u4F1A\u8BFB\u5230\uFF0C\u56DE\u7B54\u95EE\u9898\u65F6\u4F1A\u6CE8\u660E\u51FA\u5904\u3002\u5148\u653E\u6700\u5E38\u88AB\u95EE\u5230\u7684\u3002\u4E3A\u7B2C\u4E00\u7BC7\u6587\u6863\u9009\u4E2A\u6837\u5B50\uFF1A\u5B83\u4F1A\u76F4\u63A5\u6253\u5F00\u8BA9\u4F60\u5199\uFF0C\u65C1\u8FB9\u518D\u653E\u4E00\u7BC7\u7A7A\u95F4\u4F7F\u7528\u6307\u5357\u3002",
    blank: "\u7A7A\u767D\u6587\u6863",
    blankTitle: "\u672A\u547D\u540D",
    guideNote: "\u65E0\u8BBA\u9009\u54EA\u4E2A\uFF0C\u90FD\u4F1A\u540C\u65F6\u52A0\u4E0A\u4E00\u7BC7\u7B80\u77ED\u7684\u4F7F\u7528\u6307\u5357\uFF0C\u968F\u65F6\u53EF\u4EE5\u5220\u3002",
    guide: {
      title: "\u600E\u4E48\u7528\u8FD9\u4E2A\u7A7A\u95F4",
      body: "# \u600E\u4E48\u7528\u8FD9\u4E2A\u7A7A\u95F4\n\n\u300C{space}\u300D\u5B58\u653E\u56E2\u961F\u5728\u4E00\u4E2A\u4E3B\u9898\u4E0A\u77E5\u9053\u7684\u4E8B\u3002\u80FD\u8BFB\u8FD9\u4E2A\u7A7A\u95F4\u7684\u4EBA\u548C\u4ED6\u4EEC\u7684\u667A\u80FD\u4F53\uFF0C\u8BFB\u7684\u662F\u540C\u4E00\u6279\u6587\u6863\u3002\n\n## \u5199\n\n- \u70B9\u8FDB\u6B63\u6587\u76F4\u63A5\u5199\uFF1B\u505C\u4E0B\u4E00\u5206\u949F\u6216\u79BB\u5F00\u9875\u9762\u5C31\u4F1A\u4FDD\u5B58\u4E3A\u4E00\u4E2A\u7248\u672C\uFF0C\u6309 Ctrl+S \u7ACB\u5373\u4FDD\u5B58\u3002\n- \u8F93\u5165 `/` \u63D2\u5165\u6807\u9898\u3001\u5217\u8868\u3001\u8868\u683C\u3001\u63D0\u793A\u6846\u548C\u56FE\u8868\u3002\n- \u5728\u6807\u9898\u4E0B\u65B9\u76F4\u63A5\u8BBE\u7F6E\u8D1F\u8D23\u4EBA\u3001\u72B6\u6001\u548C\u6807\u7B7E\uFF0C\u8BA9\u5927\u5BB6\u77E5\u9053\u8C01\u5728\u7EF4\u62A4\u5B83\u3002\n\n## \u94FE\u63A5\n\n- \u5199 `[[\u53E6\u4E00\u7BC7\u6587\u6863]]` \u5C31\u80FD\u94FE\u63A5\u8FC7\u53BB\uFF0C\u90A3\u7BC7\u6587\u6863\u4F1A\u5728\u201C\u88AB\u5F15\u7528\u201D\u91CC\u5217\u51FA\u8FD9\u4E00\u7BC7\u3002\n- \u5199 `[[\u53E6\u4E00\u7BC7\u6587\u6863#\u67D0\u4E2A\u6807\u9898]]` \u94FE\u63A5\u5230\u5B83\u7684\u67D0\u4E00\u8282\u3002\n\n## \u4E00\u8D77\u6539\n\n- \u8F93\u5165 `@` \u63D0\u5230\u540C\u4E8B\uFF0C\u4ED6\u4F1A\u5728\u201C\u63D0\u5230\u6211\u7684\u201D\u91CC\u770B\u5230\u3002\n- \u9009\u4E2D\u4E00\u6BB5\u6587\u5B57\u5C31\u80FD\u8BC4\u8BBA\uFF0C\u8BA8\u8BBA\u8D34\u5728\u90A3\u6BB5\u65C1\u8FB9\u3002\n- \u53EA\u80FD\u9605\u8BFB\u3001\u4E0D\u80FD\u7F16\u8F91\u7684\u4EBA\u4E5F\u53EF\u4EE5\u70B9**\u7F16\u8F91**\uFF1A\u4FDD\u5B58\u65F6\u4F1A\u53D8\u6210\u4E00\u6761\u4FEE\u6539\u5EFA\u8BAE\uFF0C\u7531\u7F16\u8F91\u8005\u91C7\u7EB3\u3002\n\n## \u667A\u80FD\u4F53\n\n\u4F60\u7684\u667A\u80FD\u4F53\u4F1A\u8BFB\u53D6\u4F60\u80FD\u8BFB\u7684\u6240\u6709\u7A7A\u95F4\u7684\u540C\u6B65\u526F\u672C\uFF0C\u56DE\u7B54\u65F6\u6CE8\u660E\u4F9D\u636E\u7684\u6587\u6863\u548C\u6807\u9898\u3002\u8FD9\u4E2A\u7A7A\u95F4\u8BBE\u4E3A\u76F4\u63A5\u4FEE\u6539\u65F6\uFF0C\u7F16\u8F91\u8005\u7684\u667A\u80FD\u4F53\u6539\u5B8C\u5373\u4FDD\u5B58\uFF0C\u7A7A\u95F4\u8D1F\u8D23\u4EBA\u4F1A\u6536\u5230\u544A\u77E5\u5E76\u53EF\u4EE5\u64A4\u56DE\uFF1B\u5426\u5219\u5B83\u63D0\u51FA\u4FEE\u6539\u5EFA\u8BAE\uFF0C\u7531\u7F16\u8F91\u8005\u91C7\u7EB3\u3002\n"
    },
    shapes: {
      faq: {
        name: "\u5E38\u89C1\u95EE\u9898",
        about: "\u4E00\u4E2A\u95EE\u9898\u4E00\u7BC7\uFF1A\u7B54\u6848\u3001\u4F8B\u5916\u3001\u627E\u8C01\u3002",
        title: "\u5E38\u89C1\u95EE\u9898",
        body: "---\nstatus: \u8349\u7A3F\ntags: [\u5E38\u89C1\u95EE\u9898]\nsummary: \n---\n\n# \u5E38\u89C1\u95EE\u9898\n\n## \u95EE\u9898\n\n\u6309\u5927\u5BB6\u5B9E\u9645\u95EE\u7684\u65B9\u5F0F\u5199\u4E0B\u8FD9\u4E2A\u95EE\u9898\u3002\n\n## \u7B54\u6848\n\n\u5148\u7ED9\u4E00\u53E5\u8BDD\u7684\u7B54\u6848\uFF0C\u518D\u5199\u7EC6\u8282\u3002\n\n## \u4F8B\u5916\n\n- \u4EC0\u4E48\u60C5\u51B5\u4E0B\u7B54\u6848\u4E0D\u540C\uFF0C\u4E3A\u4EC0\u4E48\u3002\n\n## \u627E\u8C01\n\n\u7528 `@` \u63D0\u5230\u7EF4\u62A4\u8FD9\u6761\u7B54\u6848\u7684\u4EBA\u3002\n"
      },
      handbook: {
        name: "\u56E2\u961F\u624B\u518C",
        about: "\u6211\u4EEC\u662F\u8C01\u3001\u600E\u4E48\u534F\u4F5C\u3001\u5DE5\u5177\u4E0E\u8D26\u53F7\u3001\u5165\u804C\u7B2C\u4E00\u5468\u3002",
        title: "\u56E2\u961F\u624B\u518C",
        body: "---\nstatus: \u8349\u7A3F\ntags: [\u624B\u518C]\nsummary: \n---\n\n# \u56E2\u961F\u624B\u518C\n\n## \u6211\u4EEC\u662F\u8C01\n\n\u56E2\u961F\u505A\u4EC0\u4E48\u3001\u4E3A\u8C01\u505A\u3002\n\n## \u600E\u4E48\u534F\u4F5C\n\n- \u51B3\u5B9A\u5728\u54EA\u91CC\u505A\u51FA\u3001\u8BB0\u5728\u54EA\u91CC\u3002\n- \u5DE5\u4F5C\u600E\u4E48\u8BA1\u5212\u3001\u8BC4\u5BA1\u548C\u4EA4\u4ED8\u3002\n\n## \u5DE5\u5177\u4E0E\u8D26\u53F7\n\n| \u5DE5\u5177 | \u7528\u6765\u505A\u4EC0\u4E48 | \u627E\u8C01\u5F00\u901A |\n| --- | --- | --- |\n|  |  |  |\n\n## \u5165\u804C\u7B2C\u4E00\u5468\n\n- [ ] \u7B2C\u4E00\u5929\uFF1A\u5F00\u901A\u8D26\u53F7\uFF0C\u9886\u7B2C\u4E00\u4E2A\u4EFB\u52A1\u3002\n- [ ] \u5468\u4E94\u524D\uFF1A\u4EA4\u4ED8\u4E00\u4EF6\u5C0F\u4E8B\u3002\n"
      },
      decision: {
        name: "\u51B3\u7B56\u8BB0\u5F55",
        about: "\u6BCF\u4E2A\u91CD\u8981\u51B3\u5B9A\u4E00\u7BC7\uFF1A\u80CC\u666F\u3001\u9009\u4E86\u4EC0\u4E48\u3001\u653E\u5F03\u4E86\u4EC0\u4E48\u3002",
        title: "\u51B3\u7B56\u8BB0\u5F55",
        body: "---\nstatus: \u8349\u7A3F\ntags: [\u51B3\u7B56]\nsummary: \n---\n\n# \u51B3\u7B56\u8BB0\u5F55\n\n## \u80CC\u666F\n\n\u662F\u4EC0\u4E48\u903C\u7740\u6211\u4EEC\u505A\u9009\u62E9\uFF0C\u4EC0\u4E48\u65F6\u5019\u3002\n\n## \u51B3\u5B9A\n\n\u7528\u4E00\u53E5\u8BDD\u5199\u4E0B\u6211\u4EEC\u9009\u4E86\u4EC0\u4E48\u3002\n\n## \u653E\u5F03\u7684\u9009\u9879\n\n- \u4E00\u4E2A\u9009\u9879\uFF0C\u4EE5\u53CA\u4E3A\u4EC0\u4E48\u6CA1\u9009\u3002\n\n## \u540E\u679C\n\n\u5B83\u7684\u4EE3\u4EF7\uFF0C\u4EE5\u53CA\u5B83\u6392\u9664\u4E86\u4EC0\u4E48\u3002\n"
      },
      checklist: {
        name: "\u6D41\u7A0B\u4E0E\u6E05\u5355",
        about: "\u53D1\u7248\u3001\u4E0A\u7EBF\u3001\u503C\u73ED\uFF0C\u4E00\u6B65\u4E00\u884C\uFF0C\u53EF\u4EE5\u52FE\u9009\u3002",
        title: "\u6D41\u7A0B\u6E05\u5355",
        body: "---\nstatus: \u8349\u7A3F\ntags: [\u6D41\u7A0B]\nsummary: \n---\n\n# \u6D41\u7A0B\u6E05\u5355\n\n## \u4EC0\u4E48\u65F6\u5019\u7528\n\n\u8FD9\u4E2A\u6D41\u7A0B\u4ECE\u54EA\u4E00\u523B\u5F00\u59CB\u3002\n\n## \u6B65\u9AA4\n\n- [ ] \u7B2C\u4E00\u6B65\u3002\n- [ ] \u4E0B\u4E00\u6B65\u3002\n\n## \u51FA\u4E86\u95EE\u9898\n\n> [!warning]\n> \u600E\u4E48\u5B89\u5168\u5730\u505C\u4E0B\u6765\uFF0C\u627E\u8C01\u3002\n"
      }
    }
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
function useFormat() {
  const locale = useContext(Locale);
  return useMemo(() => createFormatter({ locale }), [locale]);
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
import { forwardRef, useEffect as useEffect2, useImperativeHandle, useRef as useRef3, useState as useState3 } from "react";
import { createPortal } from "react-dom";

// ../shared/src/knowledge-format.ts
var FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)(?:\r?\n)*/;
function splitFrontMatter(text2) {
  const match = FRONT_MATTER.exec(text2);
  return match ? { frontMatter: match[0], body: text2.slice(match[0].length) } : { frontMatter: "", body: text2 };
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
function headingSlug(text2) {
  return text2.trim().toLowerCase().replace(/\s+/g, "-");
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
function attachmentNamesIn(text2) {
  const names = /* @__PURE__ */ new Set();
  for (const m of text2.matchAll(WIKILINK)) {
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
function fillTemplate(text2, title, today) {
  const p = (n) => String(n).padStart(2, "0");
  const date = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`;
  return text2.replace(/\{\{\s*(title|date)\s*\}\}/g, (_m, key2) => key2 === "title" ? title : date);
}
var ARTIFACT_EMBED = "artifact:";
function readableLine(line2, nameOf) {
  return line2.replace(/@\[([^\]\n]*)\]\(([\w-]+)\)/g, (_m, name, id) => `@${nameOf(id) ?? name}`).replace(/!?\[\[([^[\]\n]+)\]\]/g, (_m, raw) => parseWikiTarget(raw).label || raw);
}

// src/blocks.ts
import { codeBlockSchema, paragraphSchema } from "@milkdown/kit/preset/commonmark";
import { InputRule } from "@milkdown/kit/prose/inputrules";
import { TextSelection } from "@milkdown/kit/prose/state";
import { $inputRule, $node, $remark, $view } from "@milkdown/kit/utils";

// src/page-top.tsx
import { ImageIcon, ImageUp, SmilePlus, Trash2 } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef } from "react";

// ../shared/src/page-art.ts
var PAGE_ART = "tw:";
var circle = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;
var box = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
var paper = (d) => ({ d, fill: "figure" });
var accent = (d) => ({ d, fill: "accent" });
var cut = (d) => ({ d, fill: "plate" });
var line = (d, tone, width) => ({ d, stroke: tone, width });
var PAGE_ICONS = [
  // A page: a sheet with its corner turned.
  { id: "page", plate: "#1E2F6D", accent: "#E8A33D", layers: [paper("M10 7H19L24 12V25H10Z"), accent("M19 7L24 12H19Z"), cut(box(13, 15, 8, 1.8, 0.9)), cut(box(13, 19, 5.5, 1.8, 0.9))] },
  // A handbook: two leaves, open.
  { id: "handbook", plate: "#283C63", accent: "#D9B44A", layers: [paper("M6 10C9 8.8 12 8.8 15.2 10.4V24C12 22.4 9 22.4 6 23.6Z"), accent("M16.8 10.4C20 8.8 23 8.8 26 10V23.6C23 22.4 20 22.4 16.8 24Z")] },
  // A checklist: rows, the first one done.
  { id: "checklist", plate: "#1F4D3A", accent: "#8FD1B5", layers: [accent(circle(10, 10.5, 2.3)), paper(box(14, 9.4, 10, 2.2, 1.1)), paper(circle(10, 16, 2.3)), paper(box(14, 14.9, 8, 2.2, 1.1)), paper(circle(10, 21.5, 2.3)), paper(box(14, 20.4, 9, 2.2, 1.1))] },
  // A decision: one way splitting in two, one taken.
  { id: "decision", plate: "#5A3A5E", accent: "#E9B8C8", layers: [line("M16 25V16.5L9.5 10M16 16.5L22.5 10", "figure", 2.4), paper(circle(9.5, 10, 2.4)), accent(circle(22.5, 10, 3))] },
  // A roadmap: a winding way to a goal.
  { id: "roadmap", plate: "#334E68", accent: "#F6B26B", layers: [line("M8 23C14 23 11.5 15.5 17 15.5S21 9.5 24 9.5", "figure", 2.2), paper(circle(8, 23, 2.3)), accent(circle(24, 9.5, 2.8))] },
  // Meeting notes: two voices, overlapping.
  { id: "meeting", plate: "#16324F", accent: "#E07A5F", layers: [paper(box(6.5, 8, 13, 9.5, 3)), paper("M9 16.5V20.5L13 16.5Z"), accent(box(12.5, 13.5, 13, 9.5, 3)), accent("M23 22V26L19 22Z")] },
  // Questions: a hook, and the point under it.
  { id: "faq", plate: "#1E5A8C", accent: "#7FD3F0", layers: [line("M12.4 12.6A3.7 3.7 0 1 1 17.6 15.7C16.4 16.4 16 17.2 16 18.7", "figure", 2.6), accent(circle(16, 23, 1.9))] },
  // A policy: a shield, and what it keeps.
  { id: "policy", plate: "#5C1F2E", accent: "#E3C27A", layers: [paper("M16 7L24 10V16C24 20.5 20.6 23.8 16 25.2C11.4 23.8 8 20.5 8 16V10Z"), accent(circle(16, 15.5, 3.2))] },
  // Onboarding: a way in.
  { id: "onboarding", plate: "#0F5257", accent: "#F28E7B", layers: [paper(box(16, 7.5, 9, 17, 1.8)), cut(circle(19.2, 16.3, 1.1)), line("M6.5 16H15M12 12.8L15.2 16L12 19.2", "accent", 2.3)] },
  // A release: something packed and tied.
  { id: "release", plate: "#3B2F6B", accent: "#8FD1B5", layers: [paper(box(8, 12, 16, 12, 1.8)), accent(box(7, 8.5, 18, 4.5, 1.6)), cut(box(15, 13, 2, 11, 0.5))] },
  // An incident: a signal that jumps.
  { id: "incident", plate: "#7A2E3B", accent: "#FFD27A", layers: [line("M6 17H11L13.5 11L17.5 22L20 15.5H23", "figure", 2.2), accent(circle(25, 15.5, 2.4))] },
  // Research: a flask, and what it holds.
  { id: "research", plate: "#0E4D64", accent: "#9AD1D4", layers: [paper("M13 7H19V12.6L24.2 22.6A2 2 0 0 1 22.4 25.5H9.6A2 2 0 0 1 7.8 22.6L13 12.6Z"), accent("M10.5 18.5H21.5L23.2 22.2A1.3 1.3 0 0 1 22 24H10A1.3 1.3 0 0 1 8.8 22.2Z")] },
  // An idea: a light, and its base.
  { id: "idea", plate: "#A2441F", accent: "#FFD27A", layers: [accent(circle(16, 13.5, 6.5)), paper(box(13, 21.5, 6, 3, 1.5))] },
  // A glossary: words as blocks, one picked out.
  { id: "glossary", plate: "#2F3B45", accent: "#F2B134", layers: [paper(box(7, 8, 8, 8, 2)), accent(box(17, 8, 8, 8, 2)), paper(box(7, 18, 18, 6, 2))] },
  // Metrics: a measure that rises.
  { id: "metrics", plate: "#1D3557", accent: "#A8DADC", layers: [line("M7 22L13 16L17 19L24 11", "figure", 2.3), accent(circle(24.5, 10.5, 2.8))] },
  // A process: steps linked, the last one lit.
  { id: "process", plate: "#4E5320", accent: "#E8C547", layers: [line("M8.5 16H23.5", "figure", 1.6), paper(circle(8.5, 16, 3)), paper(circle(16, 16, 3)), accent(circle(23.5, 16, 3))] },
  // Architecture: layers on layers.
  { id: "architecture", plate: "#22313F", accent: "#5EE0A0", layers: [paper("M16 7L25 11.5L16 16L7 11.5Z"), line("M7 16L16 20.5L25 16", "accent", 2), line("M7 20.5L16 25L25 20.5", "figure", 2)] },
  // Customers: care, given.
  { id: "customer", plate: "#8F2B4F", accent: "#F2A07B", layers: [paper("M16 24C10.2 19.6 7 16.6 7 13A4.6 4.6 0 0 1 16 11.2A4.6 4.6 0 0 1 25 13C25 16.6 21.8 19.6 16 24Z"), accent(circle(21.5, 10, 2.4))] },
  // A contract: terms, and the seal on them.
  { id: "contract", plate: "#6B4226", accent: "#E9C46A", layers: [paper(box(8.5, 7, 13, 17.5, 2)), cut(box(11.5, 11, 7, 1.8, 0.9)), cut(box(11.5, 15, 5, 1.8, 0.9)), accent(circle(21.5, 21.5, 3.8))] },
  // A schedule: days, one marked.
  { id: "schedule", plate: "#1F3A5F", accent: "#F6B26B", layers: [paper(box(7, 9, 18, 15.5, 2.5)), cut(box(9.5, 14, 13, 8, 1)), accent(box(15.5, 16.2, 4.5, 4.2, 1))] },
  // An archive: kept in drawers.
  { id: "archive", plate: "#3D405B", accent: "#E07A5F", layers: [paper(box(7, 8, 18, 5, 1.5)), paper(box(7, 14.5, 18, 5, 1.5)), paper(box(7, 21, 18, 4, 1.5)), accent(box(13.5, 16.1, 5, 1.8, 0.9))] },
  // A launch: a rise, and its flame.
  { id: "launch", plate: "#283C63", accent: "#F28E7B", layers: [paper("M16 6C20 9.4 21.6 14 20.6 19H11.4C10.4 14 12 9.4 16 6Z"), cut(circle(16, 13, 2.1)), accent("M13 20.6H19L16 26Z")] },
  // A team: people, one leading.
  { id: "team", plate: "#2E4057", accent: "#F2B134", layers: [accent(circle(16, 11, 4)), paper(circle(10.5, 19.5, 4)), paper(circle(21.5, 19.5, 4))] },
  // Strategy: a needle on a heading.
  { id: "strategy", plate: "#14213D", accent: "#FCA311", layers: [paper(circle(16, 16, 8.5)), cut(circle(16, 16, 6.6)), accent("M16 9.6L18.4 16L16 22.4L13.6 16Z"), paper(circle(16, 16, 1.4))] }
];
var PAGE_COVERS = [
  { id: "tide", tone: "light" },
  { id: "dawn", tone: "light" },
  { id: "grove", tone: "light" },
  { id: "harbor", tone: "dark" },
  { id: "aurora", tone: "light" },
  { id: "paper", tone: "light" }
];
function pageIcon(icon) {
  return icon.startsWith(PAGE_ART) ? PAGE_ICONS.find((i) => i.id === icon.slice(PAGE_ART.length)) : void 0;
}
function pageCover(cover) {
  return cover.startsWith(PAGE_ART) ? PAGE_COVERS.find((c) => c.id === cover.slice(PAGE_ART.length)) : void 0;
}

// ../shared/src/avatars.ts
var PRESET_AVATAR_STYLE = {
  size: 32,
  /** The logo's corner: 22 % of the side. */
  radius: 7,
  /** Paper: the mark's fluke (docs/design.md, "Brand colours"). */
  figure: "#F8F5EF"
};
function presetAvatarColor(avatar, tone) {
  return tone === "figure" ? PRESET_AVATAR_STYLE.figure : tone === "plate" ? avatar.plate : avatar.accent;
}
var circle2 = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;
var box2 = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
var paper2 = (d) => ({ d, fill: "figure" });
var accent2 = (d) => ({ d, fill: "accent" });
var cut2 = (d) => ({ d, fill: "plate" });
var PRESET_AVATARS = [
  // The team assistant every team is given: a spark, in the brand's navy and amber.
  { id: "assistant", plate: "#1E2F6D", accent: "#E8A33D", layers: [paper2("M15 7C15.8 12.6 18.4 15.2 24 16C18.4 16.8 15.8 19.4 15 25C14.2 19.4 11.6 16.8 6 16C11.6 15.2 14.2 12.6 15 7Z"), accent2(circle2(22.5, 9.5, 2.5))] },
  // Finance: a stack of coins, the top one gold.
  { id: "finance", plate: "#1F4D3A", accent: "#D9B44A", layers: [paper2(box2(9.5, 20, 14, 4, 2)), paper2(box2(11, 15, 14, 4, 2)), accent2(box2(8, 10, 14, 4, 2))] },
  // Administration: a grid kept in order, one cell picked out.
  { id: "admin", plate: "#5A3A5E", accent: "#E9B8C8", layers: [paper2(box2(8.5, 8.5, 6.5, 6.5, 1.5)), paper2(box2(17, 8.5, 6.5, 6.5, 1.5)), paper2(box2(8.5, 17, 6.5, 6.5, 1.5)), accent2(box2(17, 17, 6.5, 6.5, 1.5))] },
  // Human resources: two people, overlapping.
  { id: "hr", plate: "#7A2E3B", accent: "#F2A07B", layers: [accent2(circle2(19.5, 16, 5.5)), paper2(circle2(12.5, 16, 5.5))] },
  // Marketing: a voice that widens as it travels.
  { id: "marketing", plate: "#A2441F", accent: "#FFD27A", layers: [paper2("M8 13L21 8V24L8 19Z"), accent2(box2(22.5, 10.5, 2.5, 11, 1.25))] },
  // Sales and business: two halves that meet.
  { id: "sales", plate: "#16324F", accent: "#E07A5F", layers: [paper2("M7 15.5A7 7 0 0 1 21 15.5Z"), accent2("M11 16.5A7 7 0 0 0 25 16.5Z")] },
  // Engineering: a load on a foundation.
  { id: "engineer", plate: "#2F3B45", accent: "#F2B134", layers: [accent2("M16 8L23.5 18.5H8.5Z"), paper2(box2(8.5, 19.5, 15, 4.5, 1))] },
  // Product: a thing made, and the idea at its corner.
  { id: "product", plate: "#3B2F6B", accent: "#8FD1B5", layers: [paper2(box2(8, 11, 13, 13, 3)), accent2(circle2(21.5, 10.5, 4))] },
  // Legal: a balance.
  { id: "legal", plate: "#5C1F2E", accent: "#E3C27A", layers: [paper2(box2(15, 9, 2, 15, 1)), paper2(box2(7.5, 11, 17, 2, 1)), accent2("M7.5 17A3.5 3.5 0 0 0 14.5 17Z"), accent2("M17.5 17A3.5 3.5 0 0 0 24.5 17Z"), paper2(box2(12, 22.5, 8, 2, 1))] },
  // Design: form, in two shapes.
  { id: "design", plate: "#0F5257", accent: "#F28E7B", layers: [accent2(box2(15, 15, 9, 9, 1.5)), paper2(circle2(13, 13, 5))] },
  // Customer support: someone listening.
  { id: "support", plate: "#1E5A8C", accent: "#7FD3F0", layers: [paper2("M8 18A8 8 0 0 1 24 18H20.5A4.5 4.5 0 0 0 11.5 18Z"), accent2(box2(7.5, 17, 4.5, 7, 2.25)), accent2(box2(20, 17, 4.5, 7, 2.25))] },
  // Operations: a network kept running.
  {
    id: "operations",
    plate: "#4E5320",
    accent: "#E8C547",
    layers: [{ d: "M16 10.5L10 21.5H22Z", stroke: "figure", width: 1.4 }, accent2(circle2(16, 10.5, 3.2)), paper2(circle2(10, 21.5, 3.2)), paper2(circle2(22, 21.5, 3.2))]
  },
  // Project management: work laid out in time.
  { id: "project", plate: "#334E68", accent: "#F6B26B", layers: [paper2(box2(8, 9, 10, 3.6, 1.8)), accent2(box2(12, 14.2, 11, 3.6, 1.8)), paper2(box2(17, 19.4, 7, 3.6, 1.8))] },
  // Training: steps up, and where they lead.
  { id: "training", plate: "#283C63", accent: "#D9B44A", layers: [paper2("M8 24V20H13V16H18V12H24V24Z"), accent2(circle2(21, 8.5, 2.5))] },
  // Software development: an opening and a closing.
  { id: "developer", plate: "#22313F", accent: "#5EE0A0", layers: [paper2("M14 8.5L6.5 16L14 23.5L16 21.5L10.5 16L16 10.5Z"), accent2("M18 8.5L25.5 16L18 23.5L16 21.5L21.5 16L16 10.5Z")] },
  // Research: a lens on something found.
  { id: "researcher", plate: "#0E4D64", accent: "#9AD1D4", layers: [paper2(circle2(16, 16, 8)), cut2(circle2(17.6, 14.4, 5.2)), accent2(circle2(19, 13, 2.2))] },
  // Data analysis: a rising measure.
  { id: "analyst", plate: "#1D3557", accent: "#A8DADC", layers: [paper2(box2(8.5, 17, 4, 7, 2)), paper2(box2(14, 12.5, 4, 11.5, 2)), accent2(box2(19.5, 8, 4, 16, 2))] },
  // Writing: a pen's nib, and a drop of ink.
  {
    id: "writer",
    plate: "#6B4226",
    accent: "#E9C46A",
    layers: [paper2("M15 7L21 15.5L15 25L9 15.5Z"), cut2(circle2(15, 15.5, 1.6)), { d: "M15 17.5V23.5", stroke: "plate", width: 1 }, accent2(circle2(22.5, 9.5, 2.2))]
  }
];

// src/utils.ts
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// src/art.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function AvatarArt({ art, className }) {
  return /* @__PURE__ */ jsxs("svg", { viewBox: `0 0 ${PRESET_AVATAR_STYLE.size} ${PRESET_AVATAR_STYLE.size}`, "aria-hidden": true, className: cn("size-8 shrink-0", className), children: [
    /* @__PURE__ */ jsx("rect", { width: PRESET_AVATAR_STYLE.size, height: PRESET_AVATAR_STYLE.size, rx: PRESET_AVATAR_STYLE.radius, fill: art.plate }),
    art.layers.map((layer, i) => /* @__PURE__ */ jsx(
      "path",
      {
        d: layer.d,
        fill: layer.fill ? presetAvatarColor(art, layer.fill) : "none",
        stroke: layer.stroke ? presetAvatarColor(art, layer.stroke) : void 0,
        strokeWidth: layer.width ?? 1,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      },
      i
    ))
  ] });
}

// src/page-top.tsx
import { Fragment, jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var tool = "flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground";
var coverUrl = (id) => `/knowledge-covers/${id}.svg`;
function setCoverUrl(url) {
  coverUrl = url;
}
var coverArt = (id) => `75% 50% / cover no-repeat url("${coverUrl(id)}")`;
function coverLook(cover, coverImage) {
  if (cover.startsWith(PAGE_ART)) {
    const art = pageCover(cover);
    return art ? { background: coverArt(art.id), light: art.tone === "light" } : null;
  }
  const image = cover ? coverImage(cover) : null;
  return image ? { background: `linear-gradient(rgb(0 0 0 / 0.05), rgb(0 0 0 / 0.45)), center / cover no-repeat url("${image}")`, light: false } : null;
}
function PageIcon({ icon, small, fallback = null }) {
  const art = pageIcon(icon);
  if (art) return /* @__PURE__ */ jsx2(AvatarArt, { art, className: small ? "size-4" : "size-10 drop-shadow-sm" });
  if (!icon || icon.startsWith(PAGE_ART)) return /* @__PURE__ */ jsx2(Fragment, { children: fallback });
  return /* @__PURE__ */ jsx2("span", { className: cn("leading-none", small ? "grid size-4 shrink-0 place-items-center text-sm" : "text-4xl"), role: "img", "aria-hidden": true, children: icon });
}
function CoverMenu({ cover, onCover, uploading, upload, align }) {
  const t = useWords("top");
  return /* @__PURE__ */ jsx2(Popover.Portal, { children: /* @__PURE__ */ jsx2("div", { className: "kui contents", children: /* @__PURE__ */ jsxs2(Popover.Content, { align, sideOffset: 6, className: "z-50 flex w-72 flex-col gap-2 rounded-lg border bg-card p-3 text-sm text-card-foreground shadow-lg", children: [
    /* @__PURE__ */ jsx2("span", { className: "text-xs text-muted-foreground", children: t("covers") }),
    /* @__PURE__ */ jsx2("div", { className: "grid grid-cols-3 gap-1.5", children: PAGE_COVERS.map(({ id }) => /* @__PURE__ */ jsx2(Popover.Close, { asChild: true, children: /* @__PURE__ */ jsx2(
      "button",
      {
        type: "button",
        "aria-label": t(`cover.${id}`),
        title: t(`cover.${id}`),
        onClick: () => onCover(`${PAGE_ART}${id}`),
        className: cn("h-10 rounded-md ring-offset-2 ring-offset-card hover:ring-2 hover:ring-ring", cover === `${PAGE_ART}${id}` && "ring-2 ring-foreground"),
        style: { background: coverArt(id) }
      }
    ) }, id)) }),
    /* @__PURE__ */ jsxs2("button", { type: "button", disabled: uploading, onClick: upload, className: cn(tool, "justify-start"), children: [
      /* @__PURE__ */ jsx2(ImageUp, { className: "size-4", "aria-hidden": true }),
      t("upload")
    ] }),
    cover && /* @__PURE__ */ jsx2(Popover.Close, { asChild: true, children: /* @__PURE__ */ jsxs2("button", { type: "button", onClick: () => onCover(""), className: cn(tool, "justify-start text-destructive hover:text-destructive"), children: [
      /* @__PURE__ */ jsx2(Trash2, { className: "size-4", "aria-hidden": true }),
      t("removeCover")
    ] }) })
  ] }) }) });
}
function useImagePicker(onUpload) {
  const picker = useRef(null);
  const input = /* @__PURE__ */ jsx2(
    "input",
    {
      ref: picker,
      type: "file",
      accept: "image/png,image/jpeg,image/webp,image/gif",
      hidden: true,
      onChange: (e) => {
        const file = e.target.files?.[0];
        if (file) onUpload(file);
        e.target.value = "";
      }
    }
  );
  return { input, open: () => picker.current?.click() };
}
function PageTop({ icon: written, editable, look, onIcon, children, ...edit }) {
  const t = useWords("top");
  const { input, open } = useImagePicker(edit.onUpload);
  const icon = written.startsWith(PAGE_ART) && !pageIcon(written) ? "" : written;
  const iconChoices = /* @__PURE__ */ jsx2(Popover.Portal, { children: /* @__PURE__ */ jsx2("div", { className: "kui contents", children: /* @__PURE__ */ jsxs2(Popover.Content, { align: "start", sideOffset: 6, className: "z-50 flex w-72 flex-col gap-2 rounded-lg border bg-card p-3 text-sm text-card-foreground shadow-lg", children: [
    /* @__PURE__ */ jsx2("span", { className: "text-xs text-muted-foreground", children: t("icons") }),
    /* @__PURE__ */ jsx2("div", { className: "grid grid-cols-6 gap-1.5", children: PAGE_ICONS.map(({ id }) => /* @__PURE__ */ jsx2(Popover.Close, { asChild: true, children: /* @__PURE__ */ jsx2(
      "button",
      {
        type: "button",
        "aria-label": t(`icon.${id}`),
        title: t(`icon.${id}`),
        onClick: () => onIcon(`${PAGE_ART}${id}`),
        className: cn("grid place-items-center rounded-lg p-1 hover:bg-accent", icon === `${PAGE_ART}${id}` && "bg-accent ring-1 ring-foreground"),
        children: /* @__PURE__ */ jsx2(AvatarArt, { art: pageIcon(`${PAGE_ART}${id}`), className: "size-8" })
      }
    ) }, id)) }),
    /* @__PURE__ */ jsx2(
      "input",
      {
        "aria-label": t("typeIcon"),
        placeholder: t("typeIcon"),
        maxLength: 8,
        onKeyDown: (e) => {
          const typed = e.currentTarget.value.trim();
          if (e.key === "Enter" && typed) onIcon(typed);
        },
        className: "h-8 rounded-md border bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      }
    ),
    icon && /* @__PURE__ */ jsx2(Popover.Close, { asChild: true, children: /* @__PURE__ */ jsxs2("button", { type: "button", onClick: () => onIcon(""), className: cn(tool, "justify-start text-destructive hover:text-destructive"), children: [
      /* @__PURE__ */ jsx2(Trash2, { className: "size-4", "aria-hidden": true }),
      t("removeIcon")
    ] }) })
  ] }) }) });
  return /* @__PURE__ */ jsxs2("div", { className: "group/top relative mb-6 flex flex-col pt-10", children: [
    look && /* @__PURE__ */ jsxs2("div", { className: "absolute -top-6 -bottom-6 left-1/2 w-[100cqw] -translate-x-1/2 md:-top-8", children: [
      /* @__PURE__ */ jsx2("div", { className: "absolute inset-0 dark:brightness-[0.7] dark:saturate-[0.85]", style: { background: look.background } }),
      editable && /* @__PURE__ */ jsxs2(Popover.Root, { children: [
        /* @__PURE__ */ jsx2(Popover.Trigger, { className: "absolute right-4 bottom-2 rounded-md bg-background/85 px-2 py-0.5 text-xs opacity-0 shadow-sm backdrop-blur group-hover/top:opacity-100 focus-visible:opacity-100", children: t("changeCover") }),
        /* @__PURE__ */ jsx2(CoverMenu, { ...edit, upload: open, align: "end" })
      ] })
    ] }),
    editable && (!icon || !look) && /* @__PURE__ */ jsxs2("div", { className: "absolute top-1.5 -left-2 z-10 flex h-7 items-center gap-1 opacity-0 transition-opacity group-hover/top:opacity-100 focus-within:opacity-100", children: [
      input,
      !icon && /* @__PURE__ */ jsxs2(Popover.Root, { children: [
        /* @__PURE__ */ jsxs2(Popover.Trigger, { className: cn(tool, "bg-background/85"), children: [
          /* @__PURE__ */ jsx2(SmilePlus, { className: "size-4", "aria-hidden": true }),
          t("addIcon")
        ] }),
        iconChoices
      ] }),
      !look && /* @__PURE__ */ jsxs2(Popover.Root, { children: [
        /* @__PURE__ */ jsxs2(Popover.Trigger, { className: cn(tool, "bg-background/85"), children: [
          /* @__PURE__ */ jsx2(ImageIcon, { className: "size-4", "aria-hidden": true }),
          t("addCover")
        ] }),
        /* @__PURE__ */ jsx2(CoverMenu, { ...edit, upload: open, align: "start" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs2("div", { className: cn("relative flex min-w-0 items-center gap-3", look && !look.light && "text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]", look?.light && "text-[#23262d]"), children: [
      icon && (editable ? /* @__PURE__ */ jsxs2(Popover.Root, { children: [
        /* @__PURE__ */ jsx2(Popover.Trigger, { "aria-label": t("changeIcon"), title: t("changeIcon"), className: "shrink-0 rounded-lg hover:bg-black/10", children: /* @__PURE__ */ jsx2(PageIcon, { icon }) }),
        iconChoices
      ] }) : /* @__PURE__ */ jsx2("span", { className: "shrink-0", children: /* @__PURE__ */ jsx2(PageIcon, { icon }) })),
      /* @__PURE__ */ jsx2("div", { className: "min-w-0 flex-1", children })
    ] })
  ] });
}

// src/blocks.ts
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
  return state.indentLines(value, (line2, _i, blank) => `>${blank ? "" : " "}${line2}`);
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
  if (options.coverUrl) setCoverUrl(options.coverUrl);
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
    let text2 = "";
    node.forEach((child, offset) => {
      if (!child.isText || !child.text) return;
      for (let i = 0; i < child.text.length; i++) positions.push(pos + 1 + offset + i);
      text2 += child.text;
    });
    const at = text2.indexOf(quote);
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
import { Copy, GripVertical, Link2, Plus, Repeat2, Trash2 as Trash22 } from "lucide-react";
import { DropdownMenu as DropdownMenu2 } from "radix-ui";
import { useState } from "react";

// src/menu-portal.tsx
import { DropdownMenu } from "radix-ui";
import { jsx as jsx3 } from "react/jsx-runtime";
function MenuPortal({ children }) {
  return /* @__PURE__ */ jsx3(DropdownMenu.Portal, { children: /* @__PURE__ */ jsx3("div", { className: "kui contents", children }) });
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
import { useEffect, useRef as useRef2 } from "react";
import { jsx as jsx4, jsxs as jsxs3 } from "react/jsx-runtime";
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
  const list = useRef2(null);
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return /* @__PURE__ */ jsx4(
    "div",
    {
      ref: list,
      role: "listbox",
      "aria-label": label,
      style: { top: Math.min(top + 4, window.innerHeight - Math.min(items.length * 54 + 10, 288) - 8), left: Math.max(8, Math.min(left, window.innerWidth - 288)) },
      className: "fixed z-50 flex max-h-72 w-70 max-w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg",
      onMouseDown: (event) => event.preventDefault(),
      children: items.length === 0 ? /* @__PURE__ */ jsx4("p", { className: "px-2 py-1.5 text-muted-foreground", children: empty }) : items.map((item, i) => /* @__PURE__ */ jsxs3(
        "button",
        {
          type: "button",
          role: "option",
          "aria-selected": i === active,
          onMouseEnter: () => onHover(i),
          onClick: () => onPick(i),
          className: cn("rounded-md px-2 py-1.5 text-start [overflow-wrap:anywhere]", i === active && "bg-accent text-accent-foreground"),
          children: [
            /* @__PURE__ */ jsx4("span", { className: "block", children: item.label }),
            item.detail && /* @__PURE__ */ jsx4("span", { className: "block text-xs opacity-80", children: item.detail })
          ]
        },
        item.key
      ))
    }
  );
}

// src/block-handle.tsx
import { jsx as jsx5, jsxs as jsxs4 } from "react/jsx-runtime";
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
  const add = () => onHeld((ctx, at) => {
    const view = ctx.get(editorViewCtx2);
    const after = at.pos + at.node.nodeSize;
    const tr = view.state.tr.insert(after, view.state.schema.nodes.paragraph.create());
    view.dispatch(tr.setSelection(TextSelection2.create(tr.doc, after + 1)).insertText("/"));
  });
  const node = held?.node;
  const button = "grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground";
  return /* @__PURE__ */ jsx5("div", { className: "flex items-center", onPointerDown: hold, children: /* @__PURE__ */ jsxs4(DropdownMenu2.Root, { modal: false, children: [
    /* @__PURE__ */ jsx5(DropdownMenu2.Trigger, { className: cn(button, "cursor-grab active:cursor-grabbing"), "aria-label": t("handle.menu"), title: t("handle.menu"), children: /* @__PURE__ */ jsx5(GripVertical, { className: "size-4", "aria-hidden": true }) }),
    /* @__PURE__ */ jsx5(MenuPortal, { children: /* @__PURE__ */ jsxs4(DropdownMenu2.Content, { align: "start", side: "bottom", sideOffset: 4, onCloseAutoFocus: (e) => e.preventDefault(), className: "z-50 min-w-44 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg", children: [
      /* @__PURE__ */ jsxs4(DropdownMenu2.Item, { onSelect: add, className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent", children: [
        /* @__PURE__ */ jsx5(Plus, { className: "size-4 text-muted-foreground", "aria-hidden": true }),
        t("handle.add")
      ] }),
      node && turnable(node) && /* @__PURE__ */ jsxs4(DropdownMenu2.Sub, { children: [
        /* @__PURE__ */ jsxs4(DropdownMenu2.SubTrigger, { className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent data-[state=open]:bg-accent", children: [
          /* @__PURE__ */ jsx5(Repeat2, { className: "size-4 text-muted-foreground", "aria-hidden": true }),
          t("format.turnInto")
        ] }),
        /* @__PURE__ */ jsx5(MenuPortal, { children: /* @__PURE__ */ jsx5(DropdownMenu2.SubContent, { sideOffset: 4, className: "z-50 min-w-40 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg", children: TURNS.map((kind) => /* @__PURE__ */ jsx5(DropdownMenu2.Item, { onSelect: () => into(kind), className: "cursor-pointer rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent", children: t(`turn.${kind}`) }, kind)) }) })
      ] }),
      node?.type.name === "heading" && /* @__PURE__ */ jsxs4(
        DropdownMenu2.Item,
        {
          onSelect: () => {
            const id = held?.node.attrs.id;
            if (typeof id === "string" && id) onCopyLink(id);
          },
          className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent",
          children: [
            /* @__PURE__ */ jsx5(Link2, { className: "size-4 text-muted-foreground", "aria-hidden": true }),
            t("handle.copyLink")
          ]
        }
      ),
      /* @__PURE__ */ jsxs4(
        DropdownMenu2.Item,
        {
          onSelect: () => onHeld((ctx, at) => {
            const view = ctx.get(editorViewCtx2);
            view.dispatch(view.state.tr.insert(at.pos + at.node.nodeSize, at.node.copy(at.node.content)));
          }),
          className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent",
          children: [
            /* @__PURE__ */ jsx5(Copy, { className: "size-4 text-muted-foreground", "aria-hidden": true }),
            t("handle.duplicate")
          ]
        }
      ),
      /* @__PURE__ */ jsxs4(
        DropdownMenu2.Item,
        {
          onSelect: () => onHeld((ctx, at) => {
            const view = ctx.get(editorViewCtx2);
            view.dispatch(view.state.tr.delete(at.pos, at.pos + at.node.nodeSize));
          }),
          className: "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-destructive outline-none data-[highlighted]:bg-accent",
          children: [
            /* @__PURE__ */ jsx5(Trash22, { className: "size-4", "aria-hidden": true }),
            t("handle.delete")
          ]
        }
      )
    ] }) })
  ] }) });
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
import { Fragment as Fragment2, jsx as jsx6, jsxs as jsxs5 } from "react/jsx-runtime";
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
  const { selection, doc, schema: schema4 } = view.state;
  if (!view.editable || selection.empty || !(selection instanceof TextSelection3) || selection.$from.parent.type.spec.code) return null;
  const { from, to } = selection;
  const start = view.coordsAtPos(from);
  const marks = ["strong", "emphasis", "strike_through", "inlineCode", "link"].filter((name) => schema4.marks[name] && doc.rangeHasMark(from, to, schema4.marks[name]));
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
  const icon = (name, Icon, label, keys) => /* @__PURE__ */ jsx6("button", { type: "button", "aria-pressed": open.marks.includes(name), "aria-label": label, title: `${label} (${keys})`, onClick: () => mark(name), className: button(open.marks.includes(name)), children: /* @__PURE__ */ jsx6(Icon, { className: "size-4", "aria-hidden": true }) });
  return /* @__PURE__ */ jsx6(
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
      children: linking ? /* @__PURE__ */ jsxs5(
        "form",
        {
          className: "flex items-center gap-1",
          onSubmit: (e) => {
            e.preventDefault();
            link(href);
          },
          children: [
            /* @__PURE__ */ jsx6(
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
            open.marks.includes("link") && /* @__PURE__ */ jsx6("button", { type: "button", "aria-label": t("format.unlink"), title: t("format.unlink"), onClick: () => link(""), className: button(false), children: /* @__PURE__ */ jsx6(Unlink, { className: "size-4", "aria-hidden": true }) })
          ]
        }
      ) : /* @__PURE__ */ jsxs5(Fragment2, { children: [
        open.block && /* @__PURE__ */ jsxs5(DropdownMenu3.Root, { children: [
          /* @__PURE__ */ jsxs5(DropdownMenu3.Trigger, { className: "flex h-7 items-center gap-1 rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-foreground", "aria-label": t("format.turnInto"), title: t("format.turnInto"), children: [
            t(`turn.${open.block}`),
            /* @__PURE__ */ jsx6(ChevronDown, { className: "size-3.5", "aria-hidden": true })
          ] }),
          /* @__PURE__ */ jsx6(MenuPortal, { children: /* @__PURE__ */ jsx6(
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
              children: TURNS2.map((kind) => /* @__PURE__ */ jsx6(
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
        open.block && /* @__PURE__ */ jsx6("span", { className: "mx-0.5 h-5 w-px bg-border", "aria-hidden": true }),
        icon("strong", Bold, t("format.bold"), "Ctrl+B"),
        icon("emphasis", Italic, t("format.italic"), "Ctrl+I"),
        icon("strike_through", Strikethrough, t("format.strike"), "Ctrl+Alt+X"),
        icon("inlineCode", Code, t("format.code"), "Ctrl+E"),
        /* @__PURE__ */ jsx6("button", { type: "button", "aria-pressed": open.marks.includes("link"), "aria-label": t("format.link"), title: `${t("format.link")} (Ctrl+K)`, onClick: () => onLinking(true), className: button(open.marks.includes("link")), children: /* @__PURE__ */ jsx6(Link22, { className: "size-4", "aria-hidden": true }) }),
        onComment && /* @__PURE__ */ jsxs5(Fragment2, { children: [
          /* @__PURE__ */ jsx6("span", { className: "mx-0.5 h-5 w-px bg-border", "aria-hidden": true }),
          /* @__PURE__ */ jsxs5("button", { type: "button", onClick: onComment, className: "flex h-7 items-center gap-1.5 rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-foreground", children: [
            /* @__PURE__ */ jsx6(MessageSquarePlus, { className: "size-4", "aria-hidden": true }),
            t("format.comment")
          ] })
        ] })
      ] })
    }
  );
}

// src/editor.tsx
import { Fragment as Fragment3, jsx as jsx7, jsxs as jsxs6 } from "react/jsx-runtime";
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
  const root = useRef3(null);
  const changed = useRef3(onChange);
  useEffect2(() => {
    changed.current = onChange;
  });
  const editor = useRef3(null);
  const linkNode = useRef3(null);
  const views = useRef3(/* @__PURE__ */ new Set());
  const resolvers = useRef3({ resolve, attachment, artifact });
  const memberOf = useRef3(member);
  const marks = useRef3({ comments, active: activeComment });
  const placed = useRef3(onCommentsPlaced);
  const chooseArtifact = useRef3(onArtifact);
  const navigate = useRef3(onNavigate);
  const ready = useRef3(onReady);
  const links = useRef3(onLinks);
  const files = useRef3(onFiles);
  const attachFiles = useRef3(onAttach);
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
  const words2 = useRef3(blockWords());
  const hint = useRef3(t("placeholder"));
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
  const placer = useRef3(null);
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
  const commented = useRef3(onComment);
  const copiedHeading = useRef3(onCopyHeading);
  const linkAddress = useRef3(linkFor);
  useEffect2(() => {
    commented.current = onComment;
    copiedHeading.current = onCopyHeading;
    linkAddress.current = linkFor;
  });
  const [slash, setSlash] = useState3(null);
  const [active, setActive] = useState3(0);
  const dismissed = useRef3(-1);
  const shownSlash = useRef3(null);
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
  const menu = useRef3({ slash, items, active });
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
  const slashKeys = useRef3(() => false);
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
  const quoted = useRef3(onQuote);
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
          const line2 = $from.parent;
          if (readOnly || !empty || line2.type.name !== "paragraph" || line2.content.size > 0) return null;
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
                const line2 = Math.min(block2.height, parseFloat(getComputedStyle(active2.el).lineHeight) || block2.height);
                return { x: left, y: block2.top, left, top: block2.top, right: left, bottom: block2.top + line2, width: 0, height: line2 };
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
          const text2 = event.clipboardData?.getData("text/plain").trim() ?? "";
          const link = !readOnly && /^https?:\/\/\S+$/.test(text2) ? linkAddress.current?.(text2) : null;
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
  return /* @__PURE__ */ jsxs6(Fragment3, { children: [
    /* @__PURE__ */ jsx7(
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
      /* @__PURE__ */ jsx7(BlockHandle, { provider: placer, run: (edit) => editor.current?.action(edit), onCopyLink: (id) => copiedHeading.current?.(id) }),
      handleHost
    ),
    format && !slash && (focused || linking) && /* @__PURE__ */ jsx7(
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
    slash && /* @__PURE__ */ jsx7(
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
    const line2 = linesAndNewlines[i];
    if (i % 2 && !options.newlineIsToken) {
      retLines[retLines.length - 1] += line2;
    } else {
      retLines.push(line2);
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
    for (const text2 of lines(change.value)) {
      if (change.added) out.push({ kind: "added", text: text2, after: b++ });
      else if (change.removed) out.push({ kind: "removed", text: text2, before: a++ });
      else out.push({ kind: "same", text: text2, before: a++, after: b++ });
    }
  }
  return out;
}
function foldDiff(all, context = 3) {
  if (!all.some((l) => l.kind !== "same")) return [];
  const near = all.map(() => false);
  all.forEach((line2, i) => {
    if (line2.kind === "same") return;
    for (let j = Math.max(0, i - context); j <= Math.min(all.length - 1, i + context); j++) near[j] = true;
  });
  const out = [];
  let hidden = 0;
  all.forEach((line2, i) => {
    if (near[i]) {
      if (hidden) out.push({ kind: "gap", lines: hidden });
      hidden = 0;
      out.push(line2);
    } else hidden++;
  });
  if (hidden) out.push({ kind: "gap", lines: hidden });
  return out;
}
function diffStats(all) {
  return { added: all.filter((l) => l.kind === "added").length, removed: all.filter((l) => l.kind === "removed").length };
}
var words = (text2) => text2.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]|[\p{L}\p{N}_]+|\s+|./gsu) ?? [];
function diffWords(before, after) {
  const out = [];
  for (const change of diffArrays(words(before), words(after))) {
    const kind = change.added ? "added" : change.removed ? "removed" : "same";
    const text2 = change.value.join("");
    const last = out[out.length - 1];
    if (last?.kind === kind) last.text += text2;
    else if (text2) out.push({ kind, text: text2 });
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
    for (const text2 of removed.slice(paired)) lines2.push({ kind: "removed", text: text2 });
    for (const text2 of added.slice(paired)) lines2.push({ kind: "added", text: text2 });
  }
  const near = lines2.map(() => false);
  lines2.forEach((line2, i) => {
    if (line2.kind === "same") return;
    for (let j = Math.max(0, i - context); j <= Math.min(lines2.length - 1, i + context); j++) near[j] = true;
  });
  const out = [];
  let hidden = 0;
  lines2.forEach((line2, i) => {
    if (near[i]) {
      if (hidden) out.push({ kind: "gap", lines: hidden });
      hidden = 0;
      out.push(line2);
    } else hidden++;
  });
  if (hidden) out.push({ kind: "gap", lines: hidden });
  return out;
}

// src/diff.tsx
import { jsx as jsx8, jsxs as jsxs7 } from "react/jsx-runtime";
function KnowledgeDiff({ before, after, beforeLabel, afterLabel }) {
  const t = useWords("diff");
  const all = diffText(before, after);
  const rows = foldDiff(all);
  const stats = diffStats(all);
  return /* @__PURE__ */ jsxs7("div", { className: "flex min-w-0 flex-col gap-2", children: [
    /* @__PURE__ */ jsxs7("p", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", children: [
      /* @__PURE__ */ jsx8("span", { children: t("between", { before: beforeLabel, after: afterLabel }) }),
      rows.length > 0 && /* @__PURE__ */ jsx8("span", { children: t("stats", stats) })
    ] }),
    rows.length === 0 ? /* @__PURE__ */ jsx8("p", { className: "rounded-lg border p-4 text-sm text-muted-foreground", children: t("none") }) : /* @__PURE__ */ jsx8("div", { className: "overflow-x-auto rounded-lg border font-mono text-xs leading-5", children: /* @__PURE__ */ jsx8("table", { className: "w-full border-collapse", children: /* @__PURE__ */ jsx8("tbody", { children: rows.map(
      (row, i) => row.kind === "gap" ? /* @__PURE__ */ jsx8("tr", { className: "bg-muted text-muted-foreground", children: /* @__PURE__ */ jsx8("td", { colSpan: 4, className: "px-3 py-1 font-sans", children: t("hidden", { n: row.lines }) }) }, i) : /* @__PURE__ */ jsxs7("tr", { className: cn(row.kind === "added" && "bg-success/10", row.kind === "removed" && "bg-destructive/10"), children: [
        /* @__PURE__ */ jsx8("td", { className: "w-10 px-2 text-right text-muted-foreground select-none", children: row.before ?? "" }),
        /* @__PURE__ */ jsx8("td", { className: "w-10 px-2 text-right text-muted-foreground select-none", children: row.after ?? "" }),
        /* @__PURE__ */ jsx8("td", { className: "w-5 text-center text-muted-foreground select-none", "aria-hidden": true, children: row.kind === "added" ? "+" : row.kind === "removed" ? "\u2212" : "" }),
        /* @__PURE__ */ jsxs7("td", { className: cn("pr-3 whitespace-pre-wrap [overflow-wrap:anywhere]", row.kind === "removed" && "line-through decoration-muted-foreground/40"), children: [
          /* @__PURE__ */ jsx8("span", { className: "sr-only", children: row.kind === "added" ? t("added") : row.kind === "removed" ? t("removed") : "" }),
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
  if (rows.length === 0) return /* @__PURE__ */ jsx8("p", { className: "rounded-lg border p-4 text-sm text-muted-foreground", children: t("none") });
  return /* @__PURE__ */ jsx8("div", { className: "flex min-w-0 flex-col gap-1.5 text-[15px] leading-7", children: rows.map(
    (row, i) => row.kind === "gap" ? /* @__PURE__ */ jsx8("p", { className: "border-l-[3px] border-transparent pl-4 text-xs text-muted-foreground", children: t("hidden", { n: row.lines }) }, i) : /* @__PURE__ */ jsx8("p", { className: cn("min-h-4 border-l-[3px] pl-4 whitespace-pre-wrap [overflow-wrap:anywhere]", row.kind === "same" ? "border-transparent text-muted-foreground" : "border-brand"), children: row.kind === "changed" ? row.parts.map(
      (part, j) => part.kind === "same" ? /* @__PURE__ */ jsx8("span", { children: part.text }, j) : part.kind === "added" ? /* @__PURE__ */ jsxs7("ins", { className: addedText, children: [
        /* @__PURE__ */ jsx8("span", { className: "sr-only", children: t("added") }),
        part.text
      ] }, j) : /* @__PURE__ */ jsxs7("del", { className: removedText, children: [
        /* @__PURE__ */ jsx8("span", { className: "sr-only", children: t("removed") }),
        part.text
      ] }, j)
    ) : row.kind === "added" ? /* @__PURE__ */ jsxs7("ins", { className: addedText, children: [
      /* @__PURE__ */ jsx8("span", { className: "sr-only", children: t("added") }),
      row.text
    ] }) : row.kind === "removed" ? /* @__PURE__ */ jsxs7("del", { className: removedText, children: [
      /* @__PURE__ */ jsx8("span", { className: "sr-only", children: t("removed") }),
      row.text
    ] }) : row.text }, i)
  ) });
}

// src/properties.tsx
import { CircleDot, Hash, Plus as Plus2, UserRound } from "lucide-react";
import { DropdownMenu as DropdownMenu4, Popover as Popover2 } from "radix-ui";
import { useState as useState4 } from "react";

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/identity.js
var ALIAS = /* @__PURE__ */ Symbol.for("yaml.alias");
var DOC = /* @__PURE__ */ Symbol.for("yaml.document");
var MAP = /* @__PURE__ */ Symbol.for("yaml.map");
var PAIR = /* @__PURE__ */ Symbol.for("yaml.pair");
var SCALAR = /* @__PURE__ */ Symbol.for("yaml.scalar");
var SEQ = /* @__PURE__ */ Symbol.for("yaml.seq");
var NODE_TYPE = /* @__PURE__ */ Symbol.for("yaml.node.type");
var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
function isCollection(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case MAP:
      case SEQ:
        return true;
    }
  return false;
}
function isNode(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case ALIAS:
      case MAP:
      case SCALAR:
      case SEQ:
        return true;
    }
  return false;
}
var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/visit.js
var BREAK = /* @__PURE__ */ Symbol("break visit");
var SKIP = /* @__PURE__ */ Symbol("skip children");
var REMOVE = /* @__PURE__ */ Symbol("remove node");
function visit(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    visit_(null, node, visitor_, Object.freeze([]));
}
visit.BREAK = BREAK;
visit.SKIP = SKIP;
visit.REMOVE = REMOVE;
function visit_(key2, node, visitor, path) {
  const ctrl = callVisitor(key2, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key2, path, ctrl);
    return visit_(key2, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0; i < node.items.length; ++i) {
        const ci = visit_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = visit_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = visit_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
async function visitAsync(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    await visitAsync_(null, node, visitor_, Object.freeze([]));
}
visitAsync.BREAK = BREAK;
visitAsync.SKIP = SKIP;
visitAsync.REMOVE = REMOVE;
async function visitAsync_(key2, node, visitor, path) {
  const ctrl = await callVisitor(key2, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key2, path, ctrl);
    return visitAsync_(key2, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0; i < node.items.length; ++i) {
        const ci = await visitAsync_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = await visitAsync_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = await visitAsync_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
function initVisitor(visitor) {
  if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
    return Object.assign({
      Alias: visitor.Node,
      Map: visitor.Node,
      Scalar: visitor.Node,
      Seq: visitor.Node
    }, visitor.Value && {
      Map: visitor.Value,
      Scalar: visitor.Value,
      Seq: visitor.Value
    }, visitor.Collection && {
      Map: visitor.Collection,
      Seq: visitor.Collection
    }, visitor);
  }
  return visitor;
}
function callVisitor(key2, node, visitor, path) {
  if (typeof visitor === "function")
    return visitor(key2, node, path);
  if (isMap(node))
    return visitor.Map?.(key2, node, path);
  if (isSeq(node))
    return visitor.Seq?.(key2, node, path);
  if (isPair(node))
    return visitor.Pair?.(key2, node, path);
  if (isScalar(node))
    return visitor.Scalar?.(key2, node, path);
  if (isAlias(node))
    return visitor.Alias?.(key2, node, path);
  return void 0;
}
function replaceNode(key2, path, node) {
  const parent = path[path.length - 1];
  if (isCollection(parent)) {
    parent.items[key2] = node;
  } else if (isPair(parent)) {
    if (key2 === "key")
      parent.key = node;
    else
      parent.value = node;
  } else if (isDocument(parent)) {
    parent.contents = node;
  } else {
    const pt = isAlias(parent) ? "alias" : "scalar";
    throw new Error(`Cannot replace node with ${pt} parent`);
  }
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/doc/directives.js
var escapeChars = {
  "!": "%21",
  ",": "%2C",
  "[": "%5B",
  "]": "%5D",
  "{": "%7B",
  "}": "%7D"
};
var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
var Directives = class _Directives {
  constructor(yaml, tags) {
    this.docStart = null;
    this.docEnd = false;
    this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
    this.tags = Object.assign({}, _Directives.defaultTags, tags);
  }
  clone() {
    const copy = new _Directives(this.yaml, this.tags);
    copy.docStart = this.docStart;
    return copy;
  }
  /**
   * During parsing, get a Directives instance for the current document and
   * update the stream state according to the current version's spec.
   */
  atDocument() {
    const res = new _Directives(this.yaml, this.tags);
    switch (this.yaml.version) {
      case "1.1":
        this.atNextDocument = true;
        break;
      case "1.2":
        this.atNextDocument = false;
        this.yaml = {
          explicit: _Directives.defaultYaml.explicit,
          version: "1.2"
        };
        this.tags = Object.assign({}, _Directives.defaultTags);
        break;
    }
    return res;
  }
  /**
   * @param onError - May be called even if the action was successful
   * @returns `true` on success
   */
  add(line2, onError) {
    if (this.atNextDocument) {
      this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
      this.tags = Object.assign({}, _Directives.defaultTags);
      this.atNextDocument = false;
    }
    const parts = line2.trim().split(/[ \t]+/);
    const name = parts.shift();
    switch (name) {
      case "%TAG": {
        if (parts.length !== 2) {
          onError(0, "%TAG directive should contain exactly two parts");
          if (parts.length < 2)
            return false;
        }
        const [handle, prefix] = parts;
        this.tags[handle] = prefix;
        return true;
      }
      case "%YAML": {
        this.yaml.explicit = true;
        if (parts.length !== 1) {
          onError(0, "%YAML directive should contain exactly one part");
          return false;
        }
        const [version] = parts;
        if (version === "1.1" || version === "1.2") {
          this.yaml.version = version;
          return true;
        } else {
          const isValid = /^\d+\.\d+$/.test(version);
          onError(6, `Unsupported YAML version ${version}`, isValid);
          return false;
        }
      }
      default:
        onError(0, `Unknown directive ${name}`, true);
        return false;
    }
  }
  /**
   * Resolves a tag, matching handles to those defined in %TAG directives.
   *
   * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
   *   `'!local'` tag, or `null` if unresolvable.
   */
  tagName(source, onError) {
    if (source === "!")
      return "!";
    if (source[0] !== "!") {
      onError(`Not a valid tag: ${source}`);
      return null;
    }
    if (source[1] === "<") {
      const verbatim = source.slice(2, -1);
      if (verbatim === "!" || verbatim === "!!") {
        onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
        return null;
      }
      if (source[source.length - 1] !== ">")
        onError("Verbatim tags must end with a >");
      return verbatim;
    }
    const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
    if (!suffix)
      onError(`The ${source} tag has no suffix`);
    const prefix = this.tags[handle];
    if (prefix) {
      try {
        return prefix + decodeURIComponent(suffix);
      } catch (error) {
        onError(String(error));
        return null;
      }
    }
    if (handle === "!")
      return source;
    onError(`Could not resolve tag: ${source}`);
    return null;
  }
  /**
   * Given a fully resolved tag, returns its printable string form,
   * taking into account current tag prefixes and defaults.
   */
  tagString(tag) {
    for (const [handle, prefix] of Object.entries(this.tags)) {
      if (tag.startsWith(prefix))
        return handle + escapeTagName(tag.substring(prefix.length));
    }
    return tag[0] === "!" ? tag : `!<${tag}>`;
  }
  toString(doc) {
    const lines2 = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
    const tagEntries = Object.entries(this.tags);
    let tagNames;
    if (doc && tagEntries.length > 0 && isNode(doc.contents)) {
      const tags = {};
      visit(doc.contents, (_key, node) => {
        if (isNode(node) && node.tag)
          tags[node.tag] = true;
      });
      tagNames = Object.keys(tags);
    } else
      tagNames = [];
    for (const [handle, prefix] of tagEntries) {
      if (handle === "!!" && prefix === "tag:yaml.org,2002:")
        continue;
      if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
        lines2.push(`%TAG ${handle} ${prefix}`);
    }
    return lines2.join("\n");
  }
};
Directives.defaultYaml = { explicit: false, version: "1.2" };
Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/doc/anchors.js
function anchorIsValid(anchor) {
  if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
    const sa = JSON.stringify(anchor);
    const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
    throw new Error(msg);
  }
  return true;
}
function anchorNames(root) {
  const anchors = /* @__PURE__ */ new Set();
  visit(root, {
    Value(_key, node) {
      if (node.anchor)
        anchors.add(node.anchor);
    }
  });
  return anchors;
}
function findNewAnchor(prefix, exclude) {
  for (let i = 1; true; ++i) {
    const name = `${prefix}${i}`;
    if (!exclude.has(name))
      return name;
  }
}
function createNodeAnchors(doc, prefix) {
  const aliasObjects = [];
  const sourceObjects = /* @__PURE__ */ new Map();
  let prevAnchors = null;
  return {
    onAnchor: (source) => {
      aliasObjects.push(source);
      prevAnchors ?? (prevAnchors = anchorNames(doc));
      const anchor = findNewAnchor(prefix, prevAnchors);
      prevAnchors.add(anchor);
      return anchor;
    },
    /**
     * With circular references, the source node is only resolved after all
     * of its child nodes are. This is why anchors are set only after all of
     * the nodes have been created.
     */
    setAnchors: () => {
      for (const source of aliasObjects) {
        const ref = sourceObjects.get(source);
        if (typeof ref === "object" && ref.anchor && (isScalar(ref.node) || isCollection(ref.node))) {
          ref.node.anchor = ref.anchor;
        } else {
          const error = new Error("Failed to resolve repeated object (this should not happen)");
          error.source = source;
          throw error;
        }
      }
    },
    sourceObjects
  };
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/doc/applyReviver.js
function applyReviver(reviver, obj, key2, val) {
  if (val && typeof val === "object") {
    if (Array.isArray(val)) {
      for (let i = 0, len = val.length; i < len; ++i) {
        const v0 = val[i];
        const v1 = applyReviver(reviver, val, String(i), v0);
        if (v1 === void 0)
          delete val[i];
        else if (v1 !== v0)
          val[i] = v1;
      }
    } else if (val instanceof Map) {
      for (const k of Array.from(val.keys())) {
        const v0 = val.get(k);
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === void 0)
          val.delete(k);
        else if (v1 !== v0)
          val.set(k, v1);
      }
    } else if (val instanceof Set) {
      for (const v0 of Array.from(val)) {
        const v1 = applyReviver(reviver, val, v0, v0);
        if (v1 === void 0)
          val.delete(v0);
        else if (v1 !== v0) {
          val.delete(v0);
          val.add(v1);
        }
      }
    } else {
      for (const [k, v0] of Object.entries(val)) {
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === void 0)
          delete val[k];
        else if (v1 !== v0)
          val[k] = v1;
      }
    }
  }
  return reviver.call(obj, key2, val);
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/toJS.js
function toJS(value, arg, ctx) {
  if (Array.isArray(value))
    return value.map((v, i) => toJS(v, String(i), ctx));
  if (value && typeof value.toJSON === "function") {
    if (!ctx || !hasAnchor(value))
      return value.toJSON(arg, ctx);
    const data = { aliasCount: 0, count: 1, res: void 0 };
    ctx.anchors.set(value, data);
    ctx.onCreate = (res2) => {
      data.res = res2;
      delete ctx.onCreate;
    };
    const res = value.toJSON(arg, ctx);
    if (ctx.onCreate)
      ctx.onCreate(res);
    return res;
  }
  if (typeof value === "bigint" && !ctx?.keep)
    return Number(value);
  return value;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/Node.js
var NodeBase = class {
  constructor(type) {
    Object.defineProperty(this, NODE_TYPE, { value: type });
  }
  /** Create a copy of this node.  */
  clone() {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /** A plain JavaScript representation of this node. */
  toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    if (!isDocument(doc))
      throw new TypeError("A document argument is required");
    const ctx = {
      anchors: /* @__PURE__ */ new Map(),
      doc,
      keep: true,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this, "", ctx);
    if (typeof onAnchor === "function")
      for (const { count, res: res2 } of ctx.anchors.values())
        onAnchor(res2, count);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/Alias.js
var Alias = class extends NodeBase {
  constructor(source) {
    super(ALIAS);
    this.source = source;
    Object.defineProperty(this, "tag", {
      set() {
        throw new Error("Alias nodes cannot have tags");
      }
    });
  }
  /**
   * Resolve the value of this alias within `doc`, finding the last
   * instance of the `source` anchor before this node.
   */
  resolve(doc, ctx) {
    let nodes;
    if (ctx?.aliasResolveCache) {
      nodes = ctx.aliasResolveCache;
    } else {
      nodes = [];
      visit(doc, {
        Node: (_key, node) => {
          if (isAlias(node) || hasAnchor(node))
            nodes.push(node);
        }
      });
      if (ctx)
        ctx.aliasResolveCache = nodes;
    }
    let found = void 0;
    for (const node of nodes) {
      if (node === this)
        break;
      if (node.anchor === this.source)
        found = node;
    }
    return found;
  }
  toJSON(_arg, ctx) {
    if (!ctx)
      return { source: this.source };
    const { anchors, doc, maxAliasCount } = ctx;
    const source = this.resolve(doc, ctx);
    if (!source) {
      const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
      throw new ReferenceError(msg);
    }
    let data = anchors.get(source);
    if (!data) {
      toJS(source, null, ctx);
      data = anchors.get(source);
    }
    if (data?.res === void 0) {
      const msg = "This should not happen: Alias anchor was not resolved?";
      throw new ReferenceError(msg);
    }
    if (maxAliasCount >= 0) {
      data.count += 1;
      if (data.aliasCount === 0)
        data.aliasCount = getAliasCount(doc, source, anchors);
      if (data.count * data.aliasCount > maxAliasCount) {
        const msg = "Excessive alias count indicates a resource exhaustion attack";
        throw new ReferenceError(msg);
      }
    }
    return data.res;
  }
  toString(ctx, _onComment, _onChompKeep) {
    const src = `*${this.source}`;
    if (ctx) {
      anchorIsValid(this.source);
      if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
        const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
        throw new Error(msg);
      }
      if (ctx.implicitKey)
        return `${src} `;
    }
    return src;
  }
};
function getAliasCount(doc, node, anchors) {
  if (isAlias(node)) {
    const source = node.resolve(doc);
    const anchor = anchors && source && anchors.get(source);
    return anchor ? anchor.count * anchor.aliasCount : 0;
  } else if (isCollection(node)) {
    let count = 0;
    for (const item of node.items) {
      const c = getAliasCount(doc, item, anchors);
      if (c > count)
        count = c;
    }
    return count;
  } else if (isPair(node)) {
    const kc = getAliasCount(doc, node.key, anchors);
    const vc = getAliasCount(doc, node.value, anchors);
    return Math.max(kc, vc);
  }
  return 1;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/Scalar.js
var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
var Scalar = class extends NodeBase {
  constructor(value) {
    super(SCALAR);
    this.value = value;
  }
  toJSON(arg, ctx) {
    return ctx?.keep ? this.value : toJS(this.value, arg, ctx);
  }
  toString() {
    return String(this.value);
  }
};
Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
Scalar.PLAIN = "PLAIN";
Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/doc/createNode.js
var defaultTagPrefix = "tag:yaml.org,2002:";
function findTagObject(value, tagName, tags) {
  if (tagName) {
    const match = tags.filter((t) => t.tag === tagName);
    const tagObj = match.find((t) => !t.format) ?? match[0];
    if (!tagObj)
      throw new Error(`Tag ${tagName} not found`);
    return tagObj;
  }
  return tags.find((t) => t.identify?.(value) && !t.format);
}
function createNode(value, tagName, ctx) {
  if (isDocument(value))
    value = value.contents;
  if (isNode(value))
    return value;
  if (isPair(value)) {
    const map2 = ctx.schema[MAP].createNode?.(ctx.schema, null, ctx);
    map2.items.push(value);
    return map2;
  }
  if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
    value = value.valueOf();
  }
  const { aliasDuplicateObjects, onAnchor, onTagObj, schema: schema4, sourceObjects } = ctx;
  let ref = void 0;
  if (aliasDuplicateObjects && value && typeof value === "object") {
    ref = sourceObjects.get(value);
    if (ref) {
      ref.anchor ?? (ref.anchor = onAnchor(value));
      return new Alias(ref.anchor);
    } else {
      ref = { anchor: null, node: null };
      sourceObjects.set(value, ref);
    }
  }
  if (tagName?.startsWith("!!"))
    tagName = defaultTagPrefix + tagName.slice(2);
  let tagObj = findTagObject(value, tagName, schema4.tags);
  if (!tagObj) {
    if (value && typeof value.toJSON === "function") {
      value = value.toJSON();
    }
    if (!value || typeof value !== "object") {
      const node2 = new Scalar(value);
      if (ref)
        ref.node = node2;
      return node2;
    }
    tagObj = value instanceof Map ? schema4[MAP] : Symbol.iterator in Object(value) ? schema4[SEQ] : schema4[MAP];
  }
  if (onTagObj) {
    onTagObj(tagObj);
    delete ctx.onTagObj;
  }
  const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar(value);
  if (tagName)
    node.tag = tagName;
  else if (!tagObj.default)
    node.tag = tagObj.tag;
  if (ref)
    ref.node = node;
  return node;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/Collection.js
function collectionFromPath(schema4, path, value) {
  let v = value;
  for (let i = path.length - 1; i >= 0; --i) {
    const k = path[i];
    if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
      const a = [];
      a[k] = v;
      v = a;
    } else {
      v = /* @__PURE__ */ new Map([[k, v]]);
    }
  }
  return createNode(v, void 0, {
    aliasDuplicateObjects: false,
    keepUndefined: false,
    onAnchor: () => {
      throw new Error("This should not happen, please report a bug.");
    },
    schema: schema4,
    sourceObjects: /* @__PURE__ */ new Map()
  });
}
var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
var Collection = class extends NodeBase {
  constructor(type, schema4) {
    super(type);
    Object.defineProperty(this, "schema", {
      value: schema4,
      configurable: true,
      enumerable: false,
      writable: true
    });
  }
  /**
   * Create a copy of this collection.
   *
   * @param schema - If defined, overwrites the original's schema
   */
  clone(schema4) {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (schema4)
      copy.schema = schema4;
    copy.items = copy.items.map((it) => isNode(it) || isPair(it) ? it.clone(schema4) : it);
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /**
   * Adds a value to the collection. For `!!map` and `!!omap` the value must
   * be a Pair instance or a `{ key, value }` object, which may not have a key
   * that already exists in the map.
   */
  addIn(path, value) {
    if (isEmptyPath(path))
      this.add(value);
    else {
      const [key2, ...rest] = path;
      const node = this.get(key2, true);
      if (isCollection(node))
        node.addIn(rest, value);
      else if (node === void 0 && this.schema)
        this.set(key2, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
    }
  }
  /**
   * Removes a value from the collection.
   * @returns `true` if the item was found and removed.
   */
  deleteIn(path) {
    const [key2, ...rest] = path;
    if (rest.length === 0)
      return this.delete(key2);
    const node = this.get(key2, true);
    if (isCollection(node))
      return node.deleteIn(rest);
    else
      throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
  }
  /**
   * Returns item at `key`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  getIn(path, keepScalar) {
    const [key2, ...rest] = path;
    const node = this.get(key2, true);
    if (rest.length === 0)
      return !keepScalar && isScalar(node) ? node.value : node;
    else
      return isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
  }
  hasAllNullValues(allowScalar) {
    return this.items.every((node) => {
      if (!isPair(node))
        return false;
      const n = node.value;
      return n == null || allowScalar && isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
    });
  }
  /**
   * Checks if the collection includes a value with the key `key`.
   */
  hasIn(path) {
    const [key2, ...rest] = path;
    if (rest.length === 0)
      return this.has(key2);
    const node = this.get(key2, true);
    return isCollection(node) ? node.hasIn(rest) : false;
  }
  /**
   * Sets a value in this collection. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  setIn(path, value) {
    const [key2, ...rest] = path;
    if (rest.length === 0) {
      this.set(key2, value);
    } else {
      const node = this.get(key2, true);
      if (isCollection(node))
        node.setIn(rest, value);
      else if (node === void 0 && this.schema)
        this.set(key2, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
    }
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringifyComment.js
var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
function indentComment(comment, indent) {
  if (/^\n+$/.test(comment))
    return comment.substring(1);
  return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
}
var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/foldFlowLines.js
var FOLD_FLOW = "flow";
var FOLD_BLOCK = "block";
var FOLD_QUOTED = "quoted";
function foldFlowLines(text2, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
  if (!lineWidth || lineWidth < 0)
    return text2;
  if (lineWidth < minContentWidth)
    minContentWidth = 0;
  const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
  if (text2.length <= endStep)
    return text2;
  const folds = [];
  const escapedFolds = {};
  let end = lineWidth - indent.length;
  if (typeof indentAtStart === "number") {
    if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
      folds.push(0);
    else
      end = lineWidth - indentAtStart;
  }
  let split = void 0;
  let prev = void 0;
  let overflow = false;
  let i = -1;
  let escStart = -1;
  let escEnd = -1;
  if (mode === FOLD_BLOCK) {
    i = consumeMoreIndentedLines(text2, i, indent.length);
    if (i !== -1)
      end = i + endStep;
  }
  for (let ch; ch = text2[i += 1]; ) {
    if (mode === FOLD_QUOTED && ch === "\\") {
      escStart = i;
      switch (text2[i + 1]) {
        case "x":
          i += 3;
          break;
        case "u":
          i += 5;
          break;
        case "U":
          i += 9;
          break;
        default:
          i += 1;
      }
      escEnd = i;
    }
    if (ch === "\n") {
      if (mode === FOLD_BLOCK)
        i = consumeMoreIndentedLines(text2, i, indent.length);
      end = i + indent.length + endStep;
      split = void 0;
    } else {
      if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
        const next = text2[i + 1];
        if (next && next !== " " && next !== "\n" && next !== "	")
          split = i;
      }
      if (i >= end) {
        if (split) {
          folds.push(split);
          end = split + endStep;
          split = void 0;
        } else if (mode === FOLD_QUOTED) {
          while (prev === " " || prev === "	") {
            prev = ch;
            ch = text2[i += 1];
            overflow = true;
          }
          const j = i > escEnd + 1 ? i - 2 : escStart - 1;
          if (escapedFolds[j])
            return text2;
          folds.push(j);
          escapedFolds[j] = true;
          end = j + endStep;
          split = void 0;
        } else {
          overflow = true;
        }
      }
    }
    prev = ch;
  }
  if (overflow && onOverflow)
    onOverflow();
  if (folds.length === 0)
    return text2;
  if (onFold)
    onFold();
  let res = text2.slice(0, folds[0]);
  for (let i2 = 0; i2 < folds.length; ++i2) {
    const fold = folds[i2];
    const end2 = folds[i2 + 1] || text2.length;
    if (fold === 0)
      res = `
${indent}${text2.slice(0, end2)}`;
    else {
      if (mode === FOLD_QUOTED && escapedFolds[fold])
        res += `${text2[fold]}\\`;
      res += `
${indent}${text2.slice(fold + 1, end2)}`;
    }
  }
  return res;
}
function consumeMoreIndentedLines(text2, i, indent) {
  let end = i;
  let start = i + 1;
  let ch = text2[start];
  while (ch === " " || ch === "	") {
    if (i < start + indent) {
      ch = text2[++i];
    } else {
      do {
        ch = text2[++i];
      } while (ch && ch !== "\n");
      end = i;
      start = i + 1;
      ch = text2[start];
    }
  }
  return end;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringifyString.js
var getFoldOptions = (ctx, isBlock2) => ({
  indentAtStart: isBlock2 ? ctx.indent.length : ctx.indentAtStart,
  lineWidth: ctx.options.lineWidth,
  minContentWidth: ctx.options.minContentWidth
});
var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
function lineLengthOverLimit(str, lineWidth, indentLength) {
  if (!lineWidth || lineWidth < 0)
    return false;
  const limit = lineWidth - indentLength;
  const strLen = str.length;
  if (strLen <= limit)
    return false;
  for (let i = 0, start = 0; i < strLen; ++i) {
    if (str[i] === "\n") {
      if (i - start > limit)
        return true;
      start = i + 1;
      if (strLen - start <= limit)
        return false;
    }
  }
  return true;
}
function doubleQuotedString(value, ctx) {
  const json = JSON.stringify(value);
  if (ctx.options.doubleQuotedAsJSON)
    return json;
  const { implicitKey } = ctx;
  const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  let str = "";
  let start = 0;
  for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
    if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
      str += json.slice(start, i) + "\\ ";
      i += 1;
      start = i;
      ch = "\\";
    }
    if (ch === "\\")
      switch (json[i + 1]) {
        case "u":
          {
            str += json.slice(start, i);
            const code = json.substr(i + 2, 4);
            switch (code) {
              case "0000":
                str += "\\0";
                break;
              case "0007":
                str += "\\a";
                break;
              case "000b":
                str += "\\v";
                break;
              case "001b":
                str += "\\e";
                break;
              case "0085":
                str += "\\N";
                break;
              case "00a0":
                str += "\\_";
                break;
              case "2028":
                str += "\\L";
                break;
              case "2029":
                str += "\\P";
                break;
              default:
                if (code.substr(0, 2) === "00")
                  str += "\\x" + code.substr(2);
                else
                  str += json.substr(i, 6);
            }
            i += 5;
            start = i + 1;
          }
          break;
        case "n":
          if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
            i += 1;
          } else {
            str += json.slice(start, i) + "\n\n";
            while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
              str += "\n";
              i += 2;
            }
            str += indent;
            if (json[i + 2] === " ")
              str += "\\";
            i += 1;
            start = i + 1;
          }
          break;
        default:
          i += 1;
      }
  }
  str = start ? str + json.slice(start) : json;
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_QUOTED, getFoldOptions(ctx, false));
}
function singleQuotedString(value, ctx) {
  if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
    return doubleQuotedString(value, ctx);
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
  return ctx.implicitKey ? res : foldFlowLines(res, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function quotedString(value, ctx) {
  const { singleQuote } = ctx.options;
  let qs;
  if (singleQuote === false)
    qs = doubleQuotedString;
  else {
    const hasDouble = value.includes('"');
    const hasSingle = value.includes("'");
    if (hasDouble && !hasSingle)
      qs = singleQuotedString;
    else if (hasSingle && !hasDouble)
      qs = doubleQuotedString;
    else
      qs = singleQuote ? singleQuotedString : doubleQuotedString;
  }
  return qs(value, ctx);
}
var blockEndNewlines;
try {
  blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
} catch {
  blockEndNewlines = /\n+(?!\n|$)/g;
}
function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
  const { blockQuote, commentString, lineWidth } = ctx.options;
  if (!blockQuote || /\n[\t ]+$/.test(value)) {
    return quotedString(value, ctx);
  }
  const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
  const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.BLOCK_FOLDED ? false : type === Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
  if (!value)
    return literal ? "|\n" : ">\n";
  let chomp;
  let endStart;
  for (endStart = value.length; endStart > 0; --endStart) {
    const ch = value[endStart - 1];
    if (ch !== "\n" && ch !== "	" && ch !== " ")
      break;
  }
  let end = value.substring(endStart);
  const endNlPos = end.indexOf("\n");
  if (endNlPos === -1) {
    chomp = "-";
  } else if (value === end || endNlPos !== end.length - 1) {
    chomp = "+";
    if (onChompKeep)
      onChompKeep();
  } else {
    chomp = "";
  }
  if (end) {
    value = value.slice(0, -end.length);
    if (end[end.length - 1] === "\n")
      end = end.slice(0, -1);
    end = end.replace(blockEndNewlines, `$&${indent}`);
  }
  let startWithSpace = false;
  let startEnd;
  let startNlPos = -1;
  for (startEnd = 0; startEnd < value.length; ++startEnd) {
    const ch = value[startEnd];
    if (ch === " ")
      startWithSpace = true;
    else if (ch === "\n")
      startNlPos = startEnd;
    else
      break;
  }
  let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
  if (start) {
    value = value.substring(start.length);
    start = start.replace(/\n+/g, `$&${indent}`);
  }
  const indentSize = indent ? "2" : "1";
  let header = (startWithSpace ? indentSize : "") + chomp;
  if (comment) {
    header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
    if (onComment)
      onComment();
  }
  if (!literal) {
    const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
    let literalFallback = false;
    const foldOptions = getFoldOptions(ctx, true);
    if (blockQuote !== "folded" && type !== Scalar.BLOCK_FOLDED) {
      foldOptions.onOverflow = () => {
        literalFallback = true;
      };
    }
    const body = foldFlowLines(`${start}${foldedValue}${end}`, indent, FOLD_BLOCK, foldOptions);
    if (!literalFallback)
      return `>${header}
${indent}${body}`;
  }
  value = value.replace(/\n+/g, `$&${indent}`);
  return `|${header}
${indent}${start}${value}${end}`;
}
function plainString(item, ctx, onComment, onChompKeep) {
  const { type, value } = item;
  const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
  if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
    return quotedString(value, ctx);
  }
  if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
    return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
  }
  if (!implicitKey && !inFlow && type !== Scalar.PLAIN && value.includes("\n")) {
    return blockString(item, ctx, onComment, onChompKeep);
  }
  if (containsDocumentMarker(value)) {
    if (indent === "") {
      ctx.forceBlockIndent = true;
      return blockString(item, ctx, onComment, onChompKeep);
    } else if (implicitKey && indent === indentStep) {
      return quotedString(value, ctx);
    }
  }
  const str = value.replace(/\n+/g, `$&
${indent}`);
  if (actualString) {
    const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
    const { compat, tags } = ctx.doc.schema;
    if (tags.some(test) || compat?.some(test))
      return quotedString(value, ctx);
  }
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function stringifyString(item, ctx, onComment, onChompKeep) {
  const { implicitKey, inFlow } = ctx;
  const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
  let { type } = item;
  if (type !== Scalar.QUOTE_DOUBLE) {
    if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
      type = Scalar.QUOTE_DOUBLE;
  }
  const _stringify = (_type) => {
    switch (_type) {
      case Scalar.BLOCK_FOLDED:
      case Scalar.BLOCK_LITERAL:
        return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
      case Scalar.QUOTE_DOUBLE:
        return doubleQuotedString(ss.value, ctx);
      case Scalar.QUOTE_SINGLE:
        return singleQuotedString(ss.value, ctx);
      case Scalar.PLAIN:
        return plainString(ss, ctx, onComment, onChompKeep);
      default:
        return null;
    }
  };
  let res = _stringify(type);
  if (res === null) {
    const { defaultKeyType, defaultStringType } = ctx.options;
    const t = implicitKey && defaultKeyType || defaultStringType;
    res = _stringify(t);
    if (res === null)
      throw new Error(`Unsupported default string type ${t}`);
  }
  return res;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringify.js
function createStringifyContext(doc, options) {
  const opt = Object.assign({
    blockQuote: true,
    commentString: stringifyComment,
    defaultKeyType: null,
    defaultStringType: "PLAIN",
    directives: null,
    doubleQuotedAsJSON: false,
    doubleQuotedMinMultiLineLength: 40,
    falseStr: "false",
    flowCollectionPadding: true,
    indentSeq: true,
    lineWidth: 80,
    minContentWidth: 20,
    nullStr: "null",
    simpleKeys: false,
    singleQuote: null,
    trueStr: "true",
    verifyAliasOrder: true
  }, doc.schema.toStringOptions, options);
  let inFlow;
  switch (opt.collectionStyle) {
    case "block":
      inFlow = false;
      break;
    case "flow":
      inFlow = true;
      break;
    default:
      inFlow = null;
  }
  return {
    anchors: /* @__PURE__ */ new Set(),
    doc,
    flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
    indent: "",
    indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
    inFlow,
    options: opt
  };
}
function getTagObject(tags, item) {
  if (item.tag) {
    const match = tags.filter((t) => t.tag === item.tag);
    if (match.length > 0)
      return match.find((t) => t.format === item.format) ?? match[0];
  }
  let tagObj = void 0;
  let obj;
  if (isScalar(item)) {
    obj = item.value;
    let match = tags.filter((t) => t.identify?.(obj));
    if (match.length > 1) {
      const testMatch = match.filter((t) => t.test);
      if (testMatch.length > 0)
        match = testMatch;
    }
    tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
  } else {
    obj = item;
    tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
  }
  if (!tagObj) {
    const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
    throw new Error(`Tag not resolved for ${name} value`);
  }
  return tagObj;
}
function stringifyProps(node, tagObj, { anchors, doc }) {
  if (!doc.directives)
    return "";
  const props = [];
  const anchor = (isScalar(node) || isCollection(node)) && node.anchor;
  if (anchor && anchorIsValid(anchor)) {
    anchors.add(anchor);
    props.push(`&${anchor}`);
  }
  const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
  if (tag)
    props.push(doc.directives.tagString(tag));
  return props.join(" ");
}
function stringify(item, ctx, onComment, onChompKeep) {
  if (isPair(item))
    return item.toString(ctx, onComment, onChompKeep);
  if (isAlias(item)) {
    if (ctx.doc.directives)
      return item.toString(ctx);
    if (ctx.resolvedAliases?.has(item)) {
      throw new TypeError(`Cannot stringify circular structure without alias nodes`);
    } else {
      if (ctx.resolvedAliases)
        ctx.resolvedAliases.add(item);
      else
        ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
      item = item.resolve(ctx.doc);
    }
  }
  let tagObj = void 0;
  const node = isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
  tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
  const props = stringifyProps(node, tagObj, ctx);
  if (props.length > 0)
    ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
  const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : isScalar(node) ? stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
  if (!props)
    return str;
  return isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringifyPair.js
function stringifyPair({ key: key2, value }, ctx, onComment, onChompKeep) {
  const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
  let keyComment = isNode(key2) && key2.comment || null;
  if (simpleKeys) {
    if (keyComment) {
      throw new Error("With simple keys, key nodes cannot have comments");
    }
    if (isCollection(key2) || !isNode(key2) && typeof key2 === "object") {
      const msg = "With simple keys, collection cannot be used as a key value";
      throw new Error(msg);
    }
  }
  let explicitKey = !simpleKeys && (!key2 || keyComment && value == null && !ctx.inFlow || isCollection(key2) || (isScalar(key2) ? key2.type === Scalar.BLOCK_FOLDED || key2.type === Scalar.BLOCK_LITERAL : typeof key2 === "object"));
  ctx = Object.assign({}, ctx, {
    allNullValues: false,
    implicitKey: !explicitKey && (simpleKeys || !allNullValues),
    indent: indent + indentStep
  });
  let keyCommentDone = false;
  let chompKeep = false;
  let str = stringify(key2, ctx, () => keyCommentDone = true, () => chompKeep = true);
  if (!explicitKey && !ctx.inFlow && str.length > 1024) {
    if (simpleKeys)
      throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
    explicitKey = true;
  }
  if (ctx.inFlow) {
    if (allNullValues || value == null) {
      if (keyCommentDone && onComment)
        onComment();
      return str === "" ? "?" : explicitKey ? `? ${str}` : str;
    }
  } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
    str = `? ${str}`;
    if (keyComment && !keyCommentDone) {
      str += lineComment(str, ctx.indent, commentString(keyComment));
    } else if (chompKeep && onChompKeep)
      onChompKeep();
    return str;
  }
  if (keyCommentDone)
    keyComment = null;
  if (explicitKey) {
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
    str = `? ${str}
${indent}:`;
  } else {
    str = `${str}:`;
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
  }
  let vsb, vcb, valueComment;
  if (isNode(value)) {
    vsb = !!value.spaceBefore;
    vcb = value.commentBefore;
    valueComment = value.comment;
  } else {
    vsb = false;
    vcb = null;
    valueComment = null;
    if (value && typeof value === "object")
      value = doc.createNode(value);
  }
  ctx.implicitKey = false;
  if (!explicitKey && !keyComment && isScalar(value))
    ctx.indentAtStart = str.length + 1;
  chompKeep = false;
  if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && isSeq(value) && !value.flow && !value.tag && !value.anchor) {
    ctx.indent = ctx.indent.substring(2);
  }
  let valueCommentDone = false;
  const valueStr = stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
  let ws = " ";
  if (keyComment || vsb || vcb) {
    ws = vsb ? "\n" : "";
    if (vcb) {
      const cs = commentString(vcb);
      ws += `
${indentComment(cs, ctx.indent)}`;
    }
    if (valueStr === "" && !ctx.inFlow) {
      if (ws === "\n" && valueComment)
        ws = "\n\n";
    } else {
      ws += `
${ctx.indent}`;
    }
  } else if (!explicitKey && isCollection(value)) {
    const vs0 = valueStr[0];
    const nl0 = valueStr.indexOf("\n");
    const hasNewline = nl0 !== -1;
    const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
    if (hasNewline || !flow) {
      let hasPropsLine = false;
      if (hasNewline && (vs0 === "&" || vs0 === "!")) {
        let sp0 = valueStr.indexOf(" ");
        if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
          sp0 = valueStr.indexOf(" ", sp0 + 1);
        }
        if (sp0 === -1 || nl0 < sp0)
          hasPropsLine = true;
      }
      if (!hasPropsLine)
        ws = `
${ctx.indent}`;
    }
  } else if (valueStr === "" || valueStr[0] === "\n") {
    ws = "";
  }
  str += ws + valueStr;
  if (ctx.inFlow) {
    if (valueCommentDone && onComment)
      onComment();
  } else if (valueComment && !valueCommentDone) {
    str += lineComment(str, ctx.indent, commentString(valueComment));
  } else if (chompKeep && onChompKeep) {
    onChompKeep();
  }
  return str;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/log.js
function warn(logLevel, warning) {
  if (logLevel === "debug" || logLevel === "warn") {
    console.warn(warning);
  }
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/merge.js
var MERGE_KEY = "<<";
var merge = {
  identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
  default: "key",
  tag: "tag:yaml.org,2002:merge",
  test: /^<<$/,
  resolve: () => Object.assign(new Scalar(Symbol(MERGE_KEY)), {
    addToJSMap: addMergeToJSMap
  }),
  stringify: () => MERGE_KEY
};
var isMergeKey = (ctx, key2) => (merge.identify(key2) || isScalar(key2) && (!key2.type || key2.type === Scalar.PLAIN) && merge.identify(key2.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
function addMergeToJSMap(ctx, map2, value) {
  value = ctx && isAlias(value) ? value.resolve(ctx.doc) : value;
  if (isSeq(value))
    for (const it of value.items)
      mergeValue(ctx, map2, it);
  else if (Array.isArray(value))
    for (const it of value)
      mergeValue(ctx, map2, it);
  else
    mergeValue(ctx, map2, value);
}
function mergeValue(ctx, map2, value) {
  const source = ctx && isAlias(value) ? value.resolve(ctx.doc) : value;
  if (!isMap(source))
    throw new Error("Merge sources must be maps or map aliases");
  const srcMap = source.toJSON(null, ctx, Map);
  for (const [key2, value2] of srcMap) {
    if (map2 instanceof Map) {
      if (!map2.has(key2))
        map2.set(key2, value2);
    } else if (map2 instanceof Set) {
      map2.add(key2);
    } else if (!Object.prototype.hasOwnProperty.call(map2, key2)) {
      Object.defineProperty(map2, key2, {
        value: value2,
        writable: true,
        enumerable: true,
        configurable: true
      });
    }
  }
  return map2;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/addPairToJSMap.js
function addPairToJSMap(ctx, map2, { key: key2, value }) {
  if (isNode(key2) && key2.addToJSMap)
    key2.addToJSMap(ctx, map2, value);
  else if (isMergeKey(ctx, key2))
    addMergeToJSMap(ctx, map2, value);
  else {
    const jsKey = toJS(key2, "", ctx);
    if (map2 instanceof Map) {
      map2.set(jsKey, toJS(value, jsKey, ctx));
    } else if (map2 instanceof Set) {
      map2.add(jsKey);
    } else {
      const stringKey = stringifyKey(key2, jsKey, ctx);
      const jsValue = toJS(value, stringKey, ctx);
      if (stringKey in map2)
        Object.defineProperty(map2, stringKey, {
          value: jsValue,
          writable: true,
          enumerable: true,
          configurable: true
        });
      else
        map2[stringKey] = jsValue;
    }
  }
  return map2;
}
function stringifyKey(key2, jsKey, ctx) {
  if (jsKey === null)
    return "";
  if (typeof jsKey !== "object")
    return String(jsKey);
  if (isNode(key2) && ctx?.doc) {
    const strCtx = createStringifyContext(ctx.doc, {});
    strCtx.anchors = /* @__PURE__ */ new Set();
    for (const node of ctx.anchors.keys())
      strCtx.anchors.add(node.anchor);
    strCtx.inFlow = true;
    strCtx.inStringifyKey = true;
    const strKey = key2.toString(strCtx);
    if (!ctx.mapKeyWarned) {
      let jsonStr = JSON.stringify(strKey);
      if (jsonStr.length > 40)
        jsonStr = jsonStr.substring(0, 36) + '..."';
      warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
      ctx.mapKeyWarned = true;
    }
    return strKey;
  }
  return JSON.stringify(jsKey);
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/Pair.js
function createPair(key2, value, ctx) {
  const k = createNode(key2, void 0, ctx);
  const v = createNode(value, void 0, ctx);
  return new Pair(k, v);
}
var Pair = class _Pair {
  constructor(key2, value = null) {
    Object.defineProperty(this, NODE_TYPE, { value: PAIR });
    this.key = key2;
    this.value = value;
  }
  clone(schema4) {
    let { key: key2, value } = this;
    if (isNode(key2))
      key2 = key2.clone(schema4);
    if (isNode(value))
      value = value.clone(schema4);
    return new _Pair(key2, value);
  }
  toJSON(_, ctx) {
    const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
    return addPairToJSMap(ctx, pair, this);
  }
  toString(ctx, onComment, onChompKeep) {
    return ctx?.doc ? stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringifyCollection.js
function stringifyCollection(collection, ctx, options) {
  const flow = ctx.inFlow ?? collection.flow;
  const stringify4 = flow ? stringifyFlowCollection : stringifyBlockCollection;
  return stringify4(collection, ctx, options);
}
function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
  const { indent, options: { commentString } } = ctx;
  const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
  let chompKeep = false;
  const lines2 = [];
  for (let i = 0; i < items.length; ++i) {
    const item = items[i];
    let comment2 = null;
    if (isNode(item)) {
      if (!chompKeep && item.spaceBefore)
        lines2.push("");
      addCommentBefore(ctx, lines2, item.commentBefore, chompKeep);
      if (item.comment)
        comment2 = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (!chompKeep && ik.spaceBefore)
          lines2.push("");
        addCommentBefore(ctx, lines2, ik.commentBefore, chompKeep);
      }
    }
    chompKeep = false;
    let str2 = stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
    if (comment2)
      str2 += lineComment(str2, itemIndent, commentString(comment2));
    if (chompKeep && comment2)
      chompKeep = false;
    lines2.push(blockItemPrefix + str2);
  }
  let str;
  if (lines2.length === 0) {
    str = flowChars.start + flowChars.end;
  } else {
    str = lines2[0];
    for (let i = 1; i < lines2.length; ++i) {
      const line2 = lines2[i];
      str += line2 ? `
${indent}${line2}` : "\n";
    }
  }
  if (comment) {
    str += "\n" + indentComment(commentString(comment), indent);
    if (onComment)
      onComment();
  } else if (chompKeep && onChompKeep)
    onChompKeep();
  return str;
}
function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
  const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
  itemIndent += indentStep;
  const itemCtx = Object.assign({}, ctx, {
    indent: itemIndent,
    inFlow: true,
    type: null
  });
  let reqNewline = false;
  let linesAtValue = 0;
  const lines2 = [];
  for (let i = 0; i < items.length; ++i) {
    const item = items[i];
    let comment = null;
    if (isNode(item)) {
      if (item.spaceBefore)
        lines2.push("");
      addCommentBefore(ctx, lines2, item.commentBefore, false);
      if (item.comment)
        comment = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (ik.spaceBefore)
          lines2.push("");
        addCommentBefore(ctx, lines2, ik.commentBefore, false);
        if (ik.comment)
          reqNewline = true;
      }
      const iv = isNode(item.value) ? item.value : null;
      if (iv) {
        if (iv.comment)
          comment = iv.comment;
        if (iv.commentBefore)
          reqNewline = true;
      } else if (item.value == null && ik?.comment) {
        comment = ik.comment;
      }
    }
    if (comment)
      reqNewline = true;
    let str = stringify(item, itemCtx, () => comment = null);
    if (i < items.length - 1)
      str += ",";
    if (comment)
      str += lineComment(str, itemIndent, commentString(comment));
    if (!reqNewline && (lines2.length > linesAtValue || str.includes("\n")))
      reqNewline = true;
    lines2.push(str);
    linesAtValue = lines2.length;
  }
  const { start, end } = flowChars;
  if (lines2.length === 0) {
    return start + end;
  } else {
    if (!reqNewline) {
      const len = lines2.reduce((sum, line2) => sum + line2.length + 2, 2);
      reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
    }
    if (reqNewline) {
      let str = start;
      for (const line2 of lines2)
        str += line2 ? `
${indentStep}${indent}${line2}` : "\n";
      return `${str}
${indent}${end}`;
    } else {
      return `${start}${fcPadding}${lines2.join(" ")}${fcPadding}${end}`;
    }
  }
}
function addCommentBefore({ indent, options: { commentString } }, lines2, comment, chompKeep) {
  if (comment && chompKeep)
    comment = comment.replace(/^\n+/, "");
  if (comment) {
    const ic = indentComment(commentString(comment), indent);
    lines2.push(ic.trimStart());
  }
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/YAMLMap.js
function findPair(items, key2) {
  const k = isScalar(key2) ? key2.value : key2;
  for (const it of items) {
    if (isPair(it)) {
      if (it.key === key2 || it.key === k)
        return it;
      if (isScalar(it.key) && it.key.value === k)
        return it;
    }
  }
  return void 0;
}
var YAMLMap = class extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:map";
  }
  constructor(schema4) {
    super(MAP, schema4);
    this.items = [];
  }
  /**
   * A generic collection parsing method that can be extended
   * to other node classes that inherit from YAMLMap
   */
  static from(schema4, obj, ctx) {
    const { keepUndefined, replacer } = ctx;
    const map2 = new this(schema4);
    const add = (key2, value) => {
      if (typeof replacer === "function")
        value = replacer.call(obj, key2, value);
      else if (Array.isArray(replacer) && !replacer.includes(key2))
        return;
      if (value !== void 0 || keepUndefined)
        map2.items.push(createPair(key2, value, ctx));
    };
    if (obj instanceof Map) {
      for (const [key2, value] of obj)
        add(key2, value);
    } else if (obj && typeof obj === "object") {
      for (const key2 of Object.keys(obj))
        add(key2, obj[key2]);
    }
    if (typeof schema4.sortMapEntries === "function") {
      map2.items.sort(schema4.sortMapEntries);
    }
    return map2;
  }
  /**
   * Adds a value to the collection.
   *
   * @param overwrite - If not set `true`, using a key that is already in the
   *   collection will throw. Otherwise, overwrites the previous value.
   */
  add(pair, overwrite) {
    let _pair;
    if (isPair(pair))
      _pair = pair;
    else if (!pair || typeof pair !== "object" || !("key" in pair)) {
      _pair = new Pair(pair, pair?.value);
    } else
      _pair = new Pair(pair.key, pair.value);
    const prev = findPair(this.items, _pair.key);
    const sortEntries = this.schema?.sortMapEntries;
    if (prev) {
      if (!overwrite)
        throw new Error(`Key ${_pair.key} already set`);
      if (isScalar(prev.value) && isScalarValue(_pair.value))
        prev.value.value = _pair.value;
      else
        prev.value = _pair.value;
    } else if (sortEntries) {
      const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
      if (i === -1)
        this.items.push(_pair);
      else
        this.items.splice(i, 0, _pair);
    } else {
      this.items.push(_pair);
    }
  }
  delete(key2) {
    const it = findPair(this.items, key2);
    if (!it)
      return false;
    const del = this.items.splice(this.items.indexOf(it), 1);
    return del.length > 0;
  }
  get(key2, keepScalar) {
    const it = findPair(this.items, key2);
    const node = it?.value;
    return (!keepScalar && isScalar(node) ? node.value : node) ?? void 0;
  }
  has(key2) {
    return !!findPair(this.items, key2);
  }
  set(key2, value) {
    this.add(new Pair(key2, value), true);
  }
  /**
   * @param ctx - Conversion context, originally set in Document#toJS()
   * @param {Class} Type - If set, forces the returned collection type
   * @returns Instance of Type, Map, or Object
   */
  toJSON(_, ctx, Type) {
    const map2 = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
    if (ctx?.onCreate)
      ctx.onCreate(map2);
    for (const item of this.items)
      addPairToJSMap(ctx, map2, item);
    return map2;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    for (const item of this.items) {
      if (!isPair(item))
        throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
    }
    if (!ctx.allNullValues && this.hasAllNullValues(false))
      ctx = Object.assign({}, ctx, { allNullValues: true });
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "",
      flowChars: { start: "{", end: "}" },
      itemIndent: ctx.indent || "",
      onChompKeep,
      onComment
    });
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/common/map.js
var map = {
  collection: "map",
  default: true,
  nodeClass: YAMLMap,
  tag: "tag:yaml.org,2002:map",
  resolve(map2, onError) {
    if (!isMap(map2))
      onError("Expected a mapping for this tag");
    return map2;
  },
  createNode: (schema4, obj, ctx) => YAMLMap.from(schema4, obj, ctx)
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/nodes/YAMLSeq.js
var YAMLSeq = class extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:seq";
  }
  constructor(schema4) {
    super(SEQ, schema4);
    this.items = [];
  }
  add(value) {
    this.items.push(value);
  }
  /**
   * Removes a value from the collection.
   *
   * `key` must contain a representation of an integer for this to succeed.
   * It may be wrapped in a `Scalar`.
   *
   * @returns `true` if the item was found and removed.
   */
  delete(key2) {
    const idx = asItemIndex(key2);
    if (typeof idx !== "number")
      return false;
    const del = this.items.splice(idx, 1);
    return del.length > 0;
  }
  get(key2, keepScalar) {
    const idx = asItemIndex(key2);
    if (typeof idx !== "number")
      return void 0;
    const it = this.items[idx];
    return !keepScalar && isScalar(it) ? it.value : it;
  }
  /**
   * Checks if the collection includes a value with the key `key`.
   *
   * `key` must contain a representation of an integer for this to succeed.
   * It may be wrapped in a `Scalar`.
   */
  has(key2) {
    const idx = asItemIndex(key2);
    return typeof idx === "number" && idx < this.items.length;
  }
  /**
   * Sets a value in this collection. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   *
   * If `key` does not contain a representation of an integer, this will throw.
   * It may be wrapped in a `Scalar`.
   */
  set(key2, value) {
    const idx = asItemIndex(key2);
    if (typeof idx !== "number")
      throw new Error(`Expected a valid index, not ${key2}.`);
    const prev = this.items[idx];
    if (isScalar(prev) && isScalarValue(value))
      prev.value = value;
    else
      this.items[idx] = value;
  }
  toJSON(_, ctx) {
    const seq2 = [];
    if (ctx?.onCreate)
      ctx.onCreate(seq2);
    let i = 0;
    for (const item of this.items)
      seq2.push(toJS(item, String(i++), ctx));
    return seq2;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "- ",
      flowChars: { start: "[", end: "]" },
      itemIndent: (ctx.indent || "") + "  ",
      onChompKeep,
      onComment
    });
  }
  static from(schema4, obj, ctx) {
    const { replacer } = ctx;
    const seq2 = new this(schema4);
    if (obj && Symbol.iterator in Object(obj)) {
      let i = 0;
      for (let it of obj) {
        if (typeof replacer === "function") {
          const key2 = obj instanceof Set ? it : String(i++);
          it = replacer.call(obj, key2, it);
        }
        seq2.items.push(createNode(it, void 0, ctx));
      }
    }
    return seq2;
  }
};
function asItemIndex(key2) {
  let idx = isScalar(key2) ? key2.value : key2;
  if (idx && typeof idx === "string")
    idx = Number(idx);
  return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/common/seq.js
var seq = {
  collection: "seq",
  default: true,
  nodeClass: YAMLSeq,
  tag: "tag:yaml.org,2002:seq",
  resolve(seq2, onError) {
    if (!isSeq(seq2))
      onError("Expected a sequence for this tag");
    return seq2;
  },
  createNode: (schema4, obj, ctx) => YAMLSeq.from(schema4, obj, ctx)
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/common/string.js
var string = {
  identify: (value) => typeof value === "string",
  default: true,
  tag: "tag:yaml.org,2002:str",
  resolve: (str) => str,
  stringify(item, ctx, onComment, onChompKeep) {
    ctx = Object.assign({ actualString: true }, ctx);
    return stringifyString(item, ctx, onComment, onChompKeep);
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/common/null.js
var nullTag = {
  identify: (value) => value == null,
  createNode: () => new Scalar(null),
  default: true,
  tag: "tag:yaml.org,2002:null",
  test: /^(?:~|[Nn]ull|NULL)?$/,
  resolve: () => new Scalar(null),
  stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/core/bool.js
var boolTag = {
  identify: (value) => typeof value === "boolean",
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
  resolve: (str) => new Scalar(str[0] === "t" || str[0] === "T"),
  stringify({ source, value }, ctx) {
    if (source && boolTag.test.test(source)) {
      const sv = source[0] === "t" || source[0] === "T";
      if (value === sv)
        return source;
    }
    return value ? ctx.options.trueStr : ctx.options.falseStr;
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringifyNumber.js
function stringifyNumber({ format, minFractionDigits, tag, value }) {
  if (typeof value === "bigint")
    return String(value);
  const num = typeof value === "number" ? value : Number(value);
  if (!isFinite(num))
    return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
  let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
  if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^\d/.test(n)) {
    let i = n.indexOf(".");
    if (i < 0) {
      i = n.length;
      n += ".";
    }
    let d = minFractionDigits - (n.length - i - 1);
    while (d-- > 0)
      n += "0";
  }
  return n;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/core/float.js
var floatNaN = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str));
    const dot = str.indexOf(".");
    if (dot !== -1 && str[str.length - 1] === "0")
      node.minFractionDigits = str.length - dot - 1;
    return node;
  },
  stringify: stringifyNumber
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/core/int.js
var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
function intStringify(node, radix, prefix) {
  const { value } = node;
  if (intIdentify(value) && value >= 0)
    return prefix + value.toString(radix);
  return stringifyNumber(node);
}
var intOct = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^0o[0-7]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
  stringify: (node) => intStringify(node, 8, "0o")
};
var int = {
  identify: intIdentify,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^0x[0-9a-fA-F]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
  stringify: (node) => intStringify(node, 16, "0x")
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/core/schema.js
var schema = [
  map,
  seq,
  string,
  nullTag,
  boolTag,
  intOct,
  int,
  intHex,
  floatNaN,
  floatExp,
  float
];

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/json/schema.js
function intIdentify2(value) {
  return typeof value === "bigint" || Number.isInteger(value);
}
var stringifyJSON = ({ value }) => JSON.stringify(value);
var jsonScalars = [
  {
    identify: (value) => typeof value === "string",
    default: true,
    tag: "tag:yaml.org,2002:str",
    resolve: (str) => str,
    stringify: stringifyJSON
  },
  {
    identify: (value) => value == null,
    createNode: () => new Scalar(null),
    default: true,
    tag: "tag:yaml.org,2002:null",
    test: /^null$/,
    resolve: () => null,
    stringify: stringifyJSON
  },
  {
    identify: (value) => typeof value === "boolean",
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^true$|^false$/,
    resolve: (str) => str === "true",
    stringify: stringifyJSON
  },
  {
    identify: intIdentify2,
    default: true,
    tag: "tag:yaml.org,2002:int",
    test: /^-?(?:0|[1-9][0-9]*)$/,
    resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
    stringify: ({ value }) => intIdentify2(value) ? value.toString() : JSON.stringify(value)
  },
  {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
    resolve: (str) => parseFloat(str),
    stringify: stringifyJSON
  }
];
var jsonError = {
  default: true,
  tag: "",
  test: /^/,
  resolve(str, onError) {
    onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
    return str;
  }
};
var schema2 = [map, seq].concat(jsonScalars, jsonError);

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/binary.js
var binary = {
  identify: (value) => value instanceof Uint8Array,
  // Buffer inherits from Uint8Array
  default: false,
  tag: "tag:yaml.org,2002:binary",
  /**
   * Returns a Buffer in node and an Uint8Array in browsers
   *
   * To use the resulting buffer as an image, you'll want to do something like:
   *
   *   const blob = new Blob([buffer], { type: 'image/jpeg' })
   *   document.querySelector('#photo').src = URL.createObjectURL(blob)
   */
  resolve(src, onError) {
    if (typeof atob === "function") {
      const str = atob(src.replace(/[\n\r]/g, ""));
      const buffer = new Uint8Array(str.length);
      for (let i = 0; i < str.length; ++i)
        buffer[i] = str.charCodeAt(i);
      return buffer;
    } else {
      onError("This environment does not support reading binary tags; either Buffer or atob is required");
      return src;
    }
  },
  stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
    if (!value)
      return "";
    const buf = value;
    let str;
    if (typeof btoa === "function") {
      let s = "";
      for (let i = 0; i < buf.length; ++i)
        s += String.fromCharCode(buf[i]);
      str = btoa(s);
    } else {
      throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
    }
    type ?? (type = Scalar.BLOCK_LITERAL);
    if (type !== Scalar.QUOTE_DOUBLE) {
      const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
      const n = Math.ceil(str.length / lineWidth);
      const lines2 = new Array(n);
      for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
        lines2[i] = str.substr(o, lineWidth);
      }
      str = lines2.join(type === Scalar.BLOCK_LITERAL ? "\n" : " ");
    }
    return stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/pairs.js
function resolvePairs(seq2, onError) {
  if (isSeq(seq2)) {
    for (let i = 0; i < seq2.items.length; ++i) {
      let item = seq2.items[i];
      if (isPair(item))
        continue;
      else if (isMap(item)) {
        if (item.items.length > 1)
          onError("Each pair must have its own sequence indicator");
        const pair = item.items[0] || new Pair(new Scalar(null));
        if (item.commentBefore)
          pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
        if (item.comment) {
          const cn2 = pair.value ?? pair.key;
          cn2.comment = cn2.comment ? `${item.comment}
${cn2.comment}` : item.comment;
        }
        item = pair;
      }
      seq2.items[i] = isPair(item) ? item : new Pair(item);
    }
  } else
    onError("Expected a sequence for this tag");
  return seq2;
}
function createPairs(schema4, iterable, ctx) {
  const { replacer } = ctx;
  const pairs2 = new YAMLSeq(schema4);
  pairs2.tag = "tag:yaml.org,2002:pairs";
  let i = 0;
  if (iterable && Symbol.iterator in Object(iterable))
    for (let it of iterable) {
      if (typeof replacer === "function")
        it = replacer.call(iterable, String(i++), it);
      let key2, value;
      if (Array.isArray(it)) {
        if (it.length === 2) {
          key2 = it[0];
          value = it[1];
        } else
          throw new TypeError(`Expected [key, value] tuple: ${it}`);
      } else if (it && it instanceof Object) {
        const keys = Object.keys(it);
        if (keys.length === 1) {
          key2 = keys[0];
          value = it[key2];
        } else {
          throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
        }
      } else {
        key2 = it;
      }
      pairs2.items.push(createPair(key2, value, ctx));
    }
  return pairs2;
}
var pairs = {
  collection: "seq",
  default: false,
  tag: "tag:yaml.org,2002:pairs",
  resolve: resolvePairs,
  createNode: createPairs
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/omap.js
var YAMLOMap = class _YAMLOMap extends YAMLSeq {
  constructor() {
    super();
    this.add = YAMLMap.prototype.add.bind(this);
    this.delete = YAMLMap.prototype.delete.bind(this);
    this.get = YAMLMap.prototype.get.bind(this);
    this.has = YAMLMap.prototype.has.bind(this);
    this.set = YAMLMap.prototype.set.bind(this);
    this.tag = _YAMLOMap.tag;
  }
  /**
   * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
   * but TypeScript won't allow widening the signature of a child method.
   */
  toJSON(_, ctx) {
    if (!ctx)
      return super.toJSON(_);
    const map2 = /* @__PURE__ */ new Map();
    if (ctx?.onCreate)
      ctx.onCreate(map2);
    for (const pair of this.items) {
      let key2, value;
      if (isPair(pair)) {
        key2 = toJS(pair.key, "", ctx);
        value = toJS(pair.value, key2, ctx);
      } else {
        key2 = toJS(pair, "", ctx);
      }
      if (map2.has(key2))
        throw new Error("Ordered maps must not include duplicate keys");
      map2.set(key2, value);
    }
    return map2;
  }
  static from(schema4, iterable, ctx) {
    const pairs2 = createPairs(schema4, iterable, ctx);
    const omap2 = new this();
    omap2.items = pairs2.items;
    return omap2;
  }
};
YAMLOMap.tag = "tag:yaml.org,2002:omap";
var omap = {
  collection: "seq",
  identify: (value) => value instanceof Map,
  nodeClass: YAMLOMap,
  default: false,
  tag: "tag:yaml.org,2002:omap",
  resolve(seq2, onError) {
    const pairs2 = resolvePairs(seq2, onError);
    const seenKeys = [];
    for (const { key: key2 } of pairs2.items) {
      if (isScalar(key2)) {
        if (seenKeys.includes(key2.value)) {
          onError(`Ordered maps must not include duplicate keys: ${key2.value}`);
        } else {
          seenKeys.push(key2.value);
        }
      }
    }
    return Object.assign(new YAMLOMap(), pairs2);
  },
  createNode: (schema4, iterable, ctx) => YAMLOMap.from(schema4, iterable, ctx)
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/bool.js
function boolStringify({ value, source }, ctx) {
  const boolObj = value ? trueTag : falseTag;
  if (source && boolObj.test.test(source))
    return source;
  return value ? ctx.options.trueStr : ctx.options.falseStr;
}
var trueTag = {
  identify: (value) => value === true,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
  resolve: () => new Scalar(true),
  stringify: boolStringify
};
var falseTag = {
  identify: (value) => value === false,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
  resolve: () => new Scalar(false),
  stringify: boolStringify
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/float.js
var floatNaN2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str.replace(/_/g, "")),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str.replace(/_/g, "")));
    const dot = str.indexOf(".");
    if (dot !== -1) {
      const f = str.substring(dot + 1).replace(/_/g, "");
      if (f[f.length - 1] === "0")
        node.minFractionDigits = f.length;
    }
    return node;
  },
  stringify: stringifyNumber
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/int.js
var intIdentify3 = (value) => typeof value === "bigint" || Number.isInteger(value);
function intResolve2(str, offset, radix, { intAsBigInt }) {
  const sign = str[0];
  if (sign === "-" || sign === "+")
    offset += 1;
  str = str.substring(offset).replace(/_/g, "");
  if (intAsBigInt) {
    switch (radix) {
      case 2:
        str = `0b${str}`;
        break;
      case 8:
        str = `0o${str}`;
        break;
      case 16:
        str = `0x${str}`;
        break;
    }
    const n2 = BigInt(str);
    return sign === "-" ? BigInt(-1) * n2 : n2;
  }
  const n = parseInt(str, radix);
  return sign === "-" ? -1 * n : n;
}
function intStringify2(node, radix, prefix) {
  const { value } = node;
  if (intIdentify3(value)) {
    const str = value.toString(radix);
    return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
  }
  return stringifyNumber(node);
}
var intBin = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "BIN",
  test: /^[-+]?0b[0-1_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 2, opt),
  stringify: (node) => intStringify2(node, 2, "0b")
};
var intOct2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^[-+]?0[0-7_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 1, 8, opt),
  stringify: (node) => intStringify2(node, 8, "0")
};
var int2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9][0-9_]*$/,
  resolve: (str, _onError, opt) => intResolve2(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^[-+]?0x[0-9a-fA-F_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 16, opt),
  stringify: (node) => intStringify2(node, 16, "0x")
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/set.js
var YAMLSet = class _YAMLSet extends YAMLMap {
  constructor(schema4) {
    super(schema4);
    this.tag = _YAMLSet.tag;
  }
  add(key2) {
    let pair;
    if (isPair(key2))
      pair = key2;
    else if (key2 && typeof key2 === "object" && "key" in key2 && "value" in key2 && key2.value === null)
      pair = new Pair(key2.key, null);
    else
      pair = new Pair(key2, null);
    const prev = findPair(this.items, pair.key);
    if (!prev)
      this.items.push(pair);
  }
  /**
   * If `keepPair` is `true`, returns the Pair matching `key`.
   * Otherwise, returns the value of that Pair's key.
   */
  get(key2, keepPair) {
    const pair = findPair(this.items, key2);
    return !keepPair && isPair(pair) ? isScalar(pair.key) ? pair.key.value : pair.key : pair;
  }
  set(key2, value) {
    if (typeof value !== "boolean")
      throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
    const prev = findPair(this.items, key2);
    if (prev && !value) {
      this.items.splice(this.items.indexOf(prev), 1);
    } else if (!prev && value) {
      this.items.push(new Pair(key2));
    }
  }
  toJSON(_, ctx) {
    return super.toJSON(_, ctx, Set);
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    if (this.hasAllNullValues(true))
      return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
    else
      throw new Error("Set items must all have null values");
  }
  static from(schema4, iterable, ctx) {
    const { replacer } = ctx;
    const set2 = new this(schema4);
    if (iterable && Symbol.iterator in Object(iterable))
      for (let value of iterable) {
        if (typeof replacer === "function")
          value = replacer.call(iterable, value, value);
        set2.items.push(createPair(value, null, ctx));
      }
    return set2;
  }
};
YAMLSet.tag = "tag:yaml.org,2002:set";
var set = {
  collection: "map",
  identify: (value) => value instanceof Set,
  nodeClass: YAMLSet,
  default: false,
  tag: "tag:yaml.org,2002:set",
  createNode: (schema4, iterable, ctx) => YAMLSet.from(schema4, iterable, ctx),
  resolve(map2, onError) {
    if (isMap(map2)) {
      if (map2.hasAllNullValues(true))
        return Object.assign(new YAMLSet(), map2);
      else
        onError("Set items must all have null values");
    } else
      onError("Expected a mapping for this tag");
    return map2;
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/timestamp.js
function parseSexagesimal(str, asBigInt) {
  const sign = str[0];
  const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
  const num = (n) => asBigInt ? BigInt(n) : Number(n);
  const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
  return sign === "-" ? num(-1) * res : res;
}
function stringifySexagesimal(node) {
  let { value } = node;
  let num = (n) => n;
  if (typeof value === "bigint")
    num = (n) => BigInt(n);
  else if (isNaN(value) || !isFinite(value))
    return stringifyNumber(node);
  let sign = "";
  if (value < 0) {
    sign = "-";
    value *= num(-1);
  }
  const _60 = num(60);
  const parts = [value % _60];
  if (value < 60) {
    parts.unshift(0);
  } else {
    value = (value - parts[0]) / _60;
    parts.unshift(value % _60);
    if (value >= 60) {
      value = (value - parts[0]) / _60;
      parts.unshift(value);
    }
  }
  return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
}
var intTime = {
  identify: (value) => typeof value === "bigint" || Number.isInteger(value),
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
  resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
  stringify: stringifySexagesimal
};
var floatTime = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
  resolve: (str) => parseSexagesimal(str, false),
  stringify: stringifySexagesimal
};
var timestamp = {
  identify: (value) => value instanceof Date,
  default: true,
  tag: "tag:yaml.org,2002:timestamp",
  // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
  // may be omitted altogether, resulting in a date format. In such a case, the time part is
  // assumed to be 00:00:00Z (start of day, UTC).
  test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
  resolve(str) {
    const match = str.match(timestamp.test);
    if (!match)
      throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
    const [, year, month, day, hour, minute, second] = match.map(Number);
    const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
    let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
    const tz = match[8];
    if (tz && tz !== "Z") {
      let d = parseSexagesimal(tz, false);
      if (Math.abs(d) < 30)
        d *= 60;
      date -= 6e4 * d;
    }
    return new Date(date);
  },
  stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/yaml-1.1/schema.js
var schema3 = [
  map,
  seq,
  string,
  nullTag,
  trueTag,
  falseTag,
  intBin,
  intOct2,
  int2,
  intHex2,
  floatNaN2,
  floatExp2,
  float2,
  binary,
  merge,
  omap,
  pairs,
  set,
  intTime,
  floatTime,
  timestamp
];

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/tags.js
var schemas = /* @__PURE__ */ new Map([
  ["core", schema],
  ["failsafe", [map, seq, string]],
  ["json", schema2],
  ["yaml11", schema3],
  ["yaml-1.1", schema3]
]);
var tagsByName = {
  binary,
  bool: boolTag,
  float,
  floatExp,
  floatNaN,
  floatTime,
  int,
  intHex,
  intOct,
  intTime,
  map,
  merge,
  null: nullTag,
  omap,
  pairs,
  seq,
  set,
  timestamp
};
var coreKnownTags = {
  "tag:yaml.org,2002:binary": binary,
  "tag:yaml.org,2002:merge": merge,
  "tag:yaml.org,2002:omap": omap,
  "tag:yaml.org,2002:pairs": pairs,
  "tag:yaml.org,2002:set": set,
  "tag:yaml.org,2002:timestamp": timestamp
};
function getTags(customTags, schemaName, addMergeTag) {
  const schemaTags = schemas.get(schemaName);
  if (schemaTags && !customTags) {
    return addMergeTag && !schemaTags.includes(merge) ? schemaTags.concat(merge) : schemaTags.slice();
  }
  let tags = schemaTags;
  if (!tags) {
    if (Array.isArray(customTags))
      tags = [];
    else {
      const keys = Array.from(schemas.keys()).filter((key2) => key2 !== "yaml11").map((key2) => JSON.stringify(key2)).join(", ");
      throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
    }
  }
  if (Array.isArray(customTags)) {
    for (const tag of customTags)
      tags = tags.concat(tag);
  } else if (typeof customTags === "function") {
    tags = customTags(tags.slice());
  }
  if (addMergeTag)
    tags = tags.concat(merge);
  return tags.reduce((tags2, tag) => {
    const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
    if (!tagObj) {
      const tagName = JSON.stringify(tag);
      const keys = Object.keys(tagsByName).map((key2) => JSON.stringify(key2)).join(", ");
      throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
    }
    if (!tags2.includes(tagObj))
      tags2.push(tagObj);
    return tags2;
  }, []);
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/schema/Schema.js
var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
var Schema = class _Schema {
  constructor({ compat, customTags, merge: merge2, resolveKnownTags, schema: schema4, sortMapEntries, toStringDefaults }) {
    this.compat = Array.isArray(compat) ? getTags(compat, "compat") : compat ? getTags(null, compat) : null;
    this.name = typeof schema4 === "string" && schema4 || "core";
    this.knownTags = resolveKnownTags ? coreKnownTags : {};
    this.tags = getTags(customTags, this.name, merge2);
    this.toStringOptions = toStringDefaults ?? null;
    Object.defineProperty(this, MAP, { value: map });
    Object.defineProperty(this, SCALAR, { value: string });
    Object.defineProperty(this, SEQ, { value: seq });
    this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
  }
  clone() {
    const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
    copy.tags = this.tags.slice();
    return copy;
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/stringify/stringifyDocument.js
function stringifyDocument(doc, options) {
  const lines2 = [];
  let hasDirectives = options.directives === true;
  if (options.directives !== false && doc.directives) {
    const dir = doc.directives.toString(doc);
    if (dir) {
      lines2.push(dir);
      hasDirectives = true;
    } else if (doc.directives.docStart)
      hasDirectives = true;
  }
  if (hasDirectives)
    lines2.push("---");
  const ctx = createStringifyContext(doc, options);
  const { commentString } = ctx.options;
  if (doc.commentBefore) {
    if (lines2.length !== 1)
      lines2.unshift("");
    const cs = commentString(doc.commentBefore);
    lines2.unshift(indentComment(cs, ""));
  }
  let chompKeep = false;
  let contentComment = null;
  if (doc.contents) {
    if (isNode(doc.contents)) {
      if (doc.contents.spaceBefore && hasDirectives)
        lines2.push("");
      if (doc.contents.commentBefore) {
        const cs = commentString(doc.contents.commentBefore);
        lines2.push(indentComment(cs, ""));
      }
      ctx.forceBlockIndent = !!doc.comment;
      contentComment = doc.contents.comment;
    }
    const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
    let body = stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
    if (contentComment)
      body += lineComment(body, "", commentString(contentComment));
    if ((body[0] === "|" || body[0] === ">") && lines2[lines2.length - 1] === "---") {
      lines2[lines2.length - 1] = `--- ${body}`;
    } else
      lines2.push(body);
  } else {
    lines2.push(stringify(doc.contents, ctx));
  }
  if (doc.directives?.docEnd) {
    if (doc.comment) {
      const cs = commentString(doc.comment);
      if (cs.includes("\n")) {
        lines2.push("...");
        lines2.push(indentComment(cs, ""));
      } else {
        lines2.push(`... ${cs}`);
      }
    } else {
      lines2.push("...");
    }
  } else {
    let dc = doc.comment;
    if (dc && chompKeep)
      dc = dc.replace(/^\n+/, "");
    if (dc) {
      if ((!chompKeep || contentComment) && lines2[lines2.length - 1] !== "")
        lines2.push("");
      lines2.push(indentComment(commentString(dc), ""));
    }
  }
  return lines2.join("\n") + "\n";
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/doc/Document.js
var Document = class _Document {
  constructor(value, replacer, options) {
    this.commentBefore = null;
    this.comment = null;
    this.errors = [];
    this.warnings = [];
    Object.defineProperty(this, NODE_TYPE, { value: DOC });
    let _replacer = null;
    if (typeof replacer === "function" || Array.isArray(replacer)) {
      _replacer = replacer;
    } else if (options === void 0 && replacer) {
      options = replacer;
      replacer = void 0;
    }
    const opt = Object.assign({
      intAsBigInt: false,
      keepSourceTokens: false,
      logLevel: "warn",
      prettyErrors: true,
      strict: true,
      stringKeys: false,
      uniqueKeys: true,
      version: "1.2"
    }, options);
    this.options = opt;
    let { version } = opt;
    if (options?._directives) {
      this.directives = options._directives.atDocument();
      if (this.directives.yaml.explicit)
        version = this.directives.yaml.version;
    } else
      this.directives = new Directives({ version });
    this.setSchema(version, options);
    this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
  }
  /**
   * Create a deep copy of this Document and its contents.
   *
   * Custom Node values that inherit from `Object` still refer to their original instances.
   */
  clone() {
    const copy = Object.create(_Document.prototype, {
      [NODE_TYPE]: { value: DOC }
    });
    copy.commentBefore = this.commentBefore;
    copy.comment = this.comment;
    copy.errors = this.errors.slice();
    copy.warnings = this.warnings.slice();
    copy.options = Object.assign({}, this.options);
    if (this.directives)
      copy.directives = this.directives.clone();
    copy.schema = this.schema.clone();
    copy.contents = isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /** Adds a value to the document. */
  add(value) {
    if (assertCollection(this.contents))
      this.contents.add(value);
  }
  /** Adds a value to the document. */
  addIn(path, value) {
    if (assertCollection(this.contents))
      this.contents.addIn(path, value);
  }
  /**
   * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
   *
   * If `node` already has an anchor, `name` is ignored.
   * Otherwise, the `node.anchor` value will be set to `name`,
   * or if an anchor with that name is already present in the document,
   * `name` will be used as a prefix for a new unique anchor.
   * If `name` is undefined, the generated anchor will use 'a' as a prefix.
   */
  createAlias(node, name) {
    if (!node.anchor) {
      const prev = anchorNames(this);
      node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
      !name || prev.has(name) ? findNewAnchor(name || "a", prev) : name;
    }
    return new Alias(node.anchor);
  }
  createNode(value, replacer, options) {
    let _replacer = void 0;
    if (typeof replacer === "function") {
      value = replacer.call({ "": value }, "", value);
      _replacer = replacer;
    } else if (Array.isArray(replacer)) {
      const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
      const asStr = replacer.filter(keyToStr).map(String);
      if (asStr.length > 0)
        replacer = replacer.concat(asStr);
      _replacer = replacer;
    } else if (options === void 0 && replacer) {
      options = replacer;
      replacer = void 0;
    }
    const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
    const { onAnchor, setAnchors, sourceObjects } = createNodeAnchors(
      this,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
      anchorPrefix || "a"
    );
    const ctx = {
      aliasDuplicateObjects: aliasDuplicateObjects ?? true,
      keepUndefined: keepUndefined ?? false,
      onAnchor,
      onTagObj,
      replacer: _replacer,
      schema: this.schema,
      sourceObjects
    };
    const node = createNode(value, tag, ctx);
    if (flow && isCollection(node))
      node.flow = true;
    setAnchors();
    return node;
  }
  /**
   * Convert a key and a value into a `Pair` using the current schema,
   * recursively wrapping all values as `Scalar` or `Collection` nodes.
   */
  createPair(key2, value, options = {}) {
    const k = this.createNode(key2, null, options);
    const v = this.createNode(value, null, options);
    return new Pair(k, v);
  }
  /**
   * Removes a value from the document.
   * @returns `true` if the item was found and removed.
   */
  delete(key2) {
    return assertCollection(this.contents) ? this.contents.delete(key2) : false;
  }
  /**
   * Removes a value from the document.
   * @returns `true` if the item was found and removed.
   */
  deleteIn(path) {
    if (isEmptyPath(path)) {
      if (this.contents == null)
        return false;
      this.contents = null;
      return true;
    }
    return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
  }
  /**
   * Returns item at `key`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  get(key2, keepScalar) {
    return isCollection(this.contents) ? this.contents.get(key2, keepScalar) : void 0;
  }
  /**
   * Returns item at `path`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  getIn(path, keepScalar) {
    if (isEmptyPath(path))
      return !keepScalar && isScalar(this.contents) ? this.contents.value : this.contents;
    return isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
  }
  /**
   * Checks if the document includes a value with the key `key`.
   */
  has(key2) {
    return isCollection(this.contents) ? this.contents.has(key2) : false;
  }
  /**
   * Checks if the document includes a value at `path`.
   */
  hasIn(path) {
    if (isEmptyPath(path))
      return this.contents !== void 0;
    return isCollection(this.contents) ? this.contents.hasIn(path) : false;
  }
  /**
   * Sets a value in this document. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  set(key2, value) {
    if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, [key2], value);
    } else if (assertCollection(this.contents)) {
      this.contents.set(key2, value);
    }
  }
  /**
   * Sets a value in this document. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  setIn(path, value) {
    if (isEmptyPath(path)) {
      this.contents = value;
    } else if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, Array.from(path), value);
    } else if (assertCollection(this.contents)) {
      this.contents.setIn(path, value);
    }
  }
  /**
   * Change the YAML version and schema used by the document.
   * A `null` version disables support for directives, explicit tags, anchors, and aliases.
   * It also requires the `schema` option to be given as a `Schema` instance value.
   *
   * Overrides all previously set schema options.
   */
  setSchema(version, options = {}) {
    if (typeof version === "number")
      version = String(version);
    let opt;
    switch (version) {
      case "1.1":
        if (this.directives)
          this.directives.yaml.version = "1.1";
        else
          this.directives = new Directives({ version: "1.1" });
        opt = { resolveKnownTags: false, schema: "yaml-1.1" };
        break;
      case "1.2":
      case "next":
        if (this.directives)
          this.directives.yaml.version = version;
        else
          this.directives = new Directives({ version });
        opt = { resolveKnownTags: true, schema: "core" };
        break;
      case null:
        if (this.directives)
          delete this.directives;
        opt = null;
        break;
      default: {
        const sv = JSON.stringify(version);
        throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
      }
    }
    if (options.schema instanceof Object)
      this.schema = options.schema;
    else if (opt)
      this.schema = new Schema(Object.assign(opt, options));
    else
      throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
  }
  // json & jsonArg are only used from toJSON()
  toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    const ctx = {
      anchors: /* @__PURE__ */ new Map(),
      doc: this,
      keep: !json,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this.contents, jsonArg ?? "", ctx);
    if (typeof onAnchor === "function")
      for (const { count, res: res2 } of ctx.anchors.values())
        onAnchor(res2, count);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
  /**
   * A JSON representation of the document `contents`.
   *
   * @param jsonArg Used by `JSON.stringify` to indicate the array index or
   *   property name.
   */
  toJSON(jsonArg, onAnchor) {
    return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
  }
  /** A YAML representation of the document. */
  toString(options = {}) {
    if (this.errors.length > 0)
      throw new Error("Document with errors cannot be stringified");
    if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
      const s = JSON.stringify(options.indent);
      throw new Error(`"indent" option must be a positive integer, not ${s}`);
    }
    return stringifyDocument(this, options);
  }
};
function assertCollection(contents) {
  if (isCollection(contents))
    return true;
  throw new Error("Expected a YAML collection as document contents");
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/errors.js
var YAMLError = class extends Error {
  constructor(name, pos, code, message) {
    super();
    this.name = name;
    this.code = code;
    this.message = message;
    this.pos = pos;
  }
};
var YAMLParseError = class extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLParseError", pos, code, message);
  }
};
var YAMLWarning = class extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLWarning", pos, code, message);
  }
};
var prettifyError = (src, lc) => (error) => {
  if (error.pos[0] === -1)
    return;
  error.linePos = error.pos.map((pos) => lc.linePos(pos));
  const { line: line2, col } = error.linePos[0];
  error.message += ` at line ${line2}, column ${col}`;
  let ci = col - 1;
  let lineStr = src.substring(lc.lineStarts[line2 - 1], lc.lineStarts[line2]).replace(/[\n\r]+$/, "");
  if (ci >= 60 && lineStr.length > 80) {
    const trimStart = Math.min(ci - 39, lineStr.length - 79);
    lineStr = "\u2026" + lineStr.substring(trimStart);
    ci -= trimStart - 1;
  }
  if (lineStr.length > 80)
    lineStr = lineStr.substring(0, 79) + "\u2026";
  if (line2 > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
    let prev = src.substring(lc.lineStarts[line2 - 2], lc.lineStarts[line2 - 1]);
    if (prev.length > 80)
      prev = prev.substring(0, 79) + "\u2026\n";
    lineStr = prev + lineStr;
  }
  if (/[^ ]/.test(lineStr)) {
    let count = 1;
    const end = error.linePos[1];
    if (end?.line === line2 && end.col > col) {
      count = Math.max(1, Math.min(end.col - col, 80 - ci));
    }
    const pointer = " ".repeat(ci) + "^".repeat(count);
    error.message += `:

${lineStr}
${pointer}
`;
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-props.js
function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
  let spaceBefore = false;
  let atNewline = startOnNewline;
  let hasSpace = startOnNewline;
  let comment = "";
  let commentSep = "";
  let hasNewline = false;
  let reqSpace = false;
  let tab = null;
  let anchor = null;
  let tag = null;
  let newlineAfterProp = null;
  let comma = null;
  let found = null;
  let start = null;
  for (const token of tokens) {
    if (reqSpace) {
      if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
        onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      reqSpace = false;
    }
    if (tab) {
      if (atNewline && token.type !== "comment" && token.type !== "newline") {
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      }
      tab = null;
    }
    switch (token.type) {
      case "space":
        if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
          tab = token;
        }
        hasSpace = true;
        break;
      case "comment": {
        if (!hasSpace)
          onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
        const cb = token.source.substring(1) || " ";
        if (!comment)
          comment = cb;
        else
          comment += commentSep + cb;
        commentSep = "";
        atNewline = false;
        break;
      }
      case "newline":
        if (atNewline) {
          if (comment)
            comment += token.source;
          else if (!found || indicator !== "seq-item-ind")
            spaceBefore = true;
        } else
          commentSep += token.source;
        atNewline = true;
        hasNewline = true;
        if (anchor || tag)
          newlineAfterProp = token;
        hasSpace = true;
        break;
      case "anchor":
        if (anchor)
          onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
        if (token.source.endsWith(":"))
          onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
        anchor = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      case "tag": {
        if (tag)
          onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
        tag = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      }
      case indicator:
        if (anchor || tag)
          onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
        if (found)
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
        found = token;
        atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
        hasSpace = false;
        break;
      case "comma":
        if (flow) {
          if (comma)
            onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
          comma = token;
          atNewline = false;
          hasSpace = false;
          break;
        }
      // else fallthrough
      default:
        onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
        atNewline = false;
        hasSpace = false;
    }
  }
  const last = tokens[tokens.length - 1];
  const end = last ? last.offset + last.source.length : offset;
  if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
    onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
  }
  if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
    onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
  return {
    comma,
    found,
    spaceBefore,
    comment,
    hasNewline,
    anchor,
    tag,
    newlineAfterProp,
    end,
    start: start ?? end
  };
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/util-contains-newline.js
function containsNewline(key2) {
  if (!key2)
    return null;
  switch (key2.type) {
    case "alias":
    case "scalar":
    case "double-quoted-scalar":
    case "single-quoted-scalar":
      if (key2.source.includes("\n"))
        return true;
      if (key2.end) {
        for (const st of key2.end)
          if (st.type === "newline")
            return true;
      }
      return false;
    case "flow-collection":
      for (const it of key2.items) {
        for (const st of it.start)
          if (st.type === "newline")
            return true;
        if (it.sep) {
          for (const st of it.sep)
            if (st.type === "newline")
              return true;
        }
        if (containsNewline(it.key) || containsNewline(it.value))
          return true;
      }
      return false;
    default:
      return true;
  }
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/util-flow-indent-check.js
function flowIndentCheck(indent, fc, onError) {
  if (fc?.type === "flow-collection") {
    const end = fc.end[0];
    if (end.indent === indent && (end.source === "]" || end.source === "}") && containsNewline(fc)) {
      const msg = "Flow end indicator should be more indented than parent";
      onError(end, "BAD_INDENT", msg, true);
    }
  }
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/util-map-includes.js
function mapIncludes(ctx, items, search) {
  const { uniqueKeys } = ctx.options;
  if (uniqueKeys === false)
    return false;
  const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || isScalar(a) && isScalar(b) && a.value === b.value;
  return items.some((pair) => isEqual(pair.key, search));
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-block-map.js
var startColMsg = "All mapping items must start at the same column";
function resolveBlockMap({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, bm, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLMap;
  const map2 = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  let offset = bm.offset;
  let commentEnd = null;
  for (const collItem of bm.items) {
    const { start, key: key2, sep, value } = collItem;
    const keyProps = resolveProps(start, {
      indicator: "explicit-key-ind",
      next: key2 ?? sep?.[0],
      offset,
      onError,
      parentIndent: bm.indent,
      startOnNewline: true
    });
    const implicitKey = !keyProps.found;
    if (implicitKey) {
      if (key2) {
        if (key2.type === "block-seq")
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
        else if ("indent" in key2 && key2.indent !== bm.indent)
          onError(offset, "BAD_INDENT", startColMsg);
      }
      if (!keyProps.anchor && !keyProps.tag && !sep) {
        commentEnd = keyProps.end;
        if (keyProps.comment) {
          if (map2.comment)
            map2.comment += "\n" + keyProps.comment;
          else
            map2.comment = keyProps.comment;
        }
        continue;
      }
      if (keyProps.newlineAfterProp || containsNewline(key2)) {
        onError(key2 ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
      }
    } else if (keyProps.found?.indent !== bm.indent) {
      onError(offset, "BAD_INDENT", startColMsg);
    }
    ctx.atKey = true;
    const keyStart = keyProps.end;
    const keyNode = key2 ? composeNode2(ctx, key2, keyProps, onError) : composeEmptyNode2(ctx, keyStart, start, null, keyProps, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bm.indent, key2, onError);
    ctx.atKey = false;
    if (mapIncludes(ctx, map2.items, keyNode))
      onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
    const valueProps = resolveProps(sep ?? [], {
      indicator: "map-value-ind",
      next: value,
      offset: keyNode.range[2],
      onError,
      parentIndent: bm.indent,
      startOnNewline: !key2 || key2.type === "block-scalar"
    });
    offset = valueProps.end;
    if (valueProps.found) {
      if (implicitKey) {
        if (value?.type === "block-map" && !valueProps.hasNewline)
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
        if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
          onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
      }
      const valueNode = value ? composeNode2(ctx, value, valueProps, onError) : composeEmptyNode2(ctx, offset, sep, null, valueProps, onError);
      if (ctx.schema.compat)
        flowIndentCheck(bm.indent, value, onError);
      offset = valueNode.range[2];
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map2.items.push(pair);
    } else {
      if (implicitKey)
        onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
      if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += "\n" + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map2.items.push(pair);
    }
  }
  if (commentEnd && commentEnd < offset)
    onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
  map2.range = [bm.offset, offset, commentEnd ?? offset];
  return map2;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-block-seq.js
function resolveBlockSeq({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, bs, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLSeq;
  const seq2 = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = bs.offset;
  let commentEnd = null;
  for (const { start, value } of bs.items) {
    const props = resolveProps(start, {
      indicator: "seq-item-ind",
      next: value,
      offset,
      onError,
      parentIndent: bs.indent,
      startOnNewline: true
    });
    if (!props.found) {
      if (props.anchor || props.tag || value) {
        if (value?.type === "block-seq")
          onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
        else
          onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
      } else {
        commentEnd = props.end;
        if (props.comment)
          seq2.comment = props.comment;
        continue;
      }
    }
    const node = value ? composeNode2(ctx, value, props, onError) : composeEmptyNode2(ctx, props.end, start, null, props, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bs.indent, value, onError);
    offset = node.range[2];
    seq2.items.push(node);
  }
  seq2.range = [bs.offset, offset, commentEnd ?? offset];
  return seq2;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-end.js
function resolveEnd(end, offset, reqSpace, onError) {
  let comment = "";
  if (end) {
    let hasSpace = false;
    let sep = "";
    for (const token of end) {
      const { source, type } = token;
      switch (type) {
        case "space":
          hasSpace = true;
          break;
        case "comment": {
          if (reqSpace && !hasSpace)
            onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
          const cb = source.substring(1) || " ";
          if (!comment)
            comment = cb;
          else
            comment += sep + cb;
          sep = "";
          break;
        }
        case "newline":
          if (comment)
            sep += source;
          hasSpace = true;
          break;
        default:
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
      }
      offset += source.length;
    }
  }
  return { comment, offset };
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-flow-collection.js
var blockMsg = "Block collections are not allowed within flow collections";
var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
function resolveFlowCollection({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, fc, onError, tag) {
  const isMap2 = fc.start.source === "{";
  const fcName = isMap2 ? "flow map" : "flow sequence";
  const NodeClass = tag?.nodeClass ?? (isMap2 ? YAMLMap : YAMLSeq);
  const coll = new NodeClass(ctx.schema);
  coll.flow = true;
  const atRoot = ctx.atRoot;
  if (atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = fc.offset + fc.start.source.length;
  for (let i = 0; i < fc.items.length; ++i) {
    const collItem = fc.items[i];
    const { start, key: key2, sep, value } = collItem;
    const props = resolveProps(start, {
      flow: fcName,
      indicator: "explicit-key-ind",
      next: key2 ?? sep?.[0],
      offset,
      onError,
      parentIndent: fc.indent,
      startOnNewline: false
    });
    if (!props.found) {
      if (!props.anchor && !props.tag && !sep && !value) {
        if (i === 0 && props.comma)
          onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        else if (i < fc.items.length - 1)
          onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
        if (props.comment) {
          if (coll.comment)
            coll.comment += "\n" + props.comment;
          else
            coll.comment = props.comment;
        }
        offset = props.end;
        continue;
      }
      if (!isMap2 && ctx.options.strict && containsNewline(key2))
        onError(
          key2,
          // checked by containsNewline()
          "MULTILINE_IMPLICIT_KEY",
          "Implicit keys of flow sequence pairs need to be on a single line"
        );
    }
    if (i === 0) {
      if (props.comma)
        onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
    } else {
      if (!props.comma)
        onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
      if (props.comment) {
        let prevItemComment = "";
        loop: for (const st of start) {
          switch (st.type) {
            case "comma":
            case "space":
              break;
            case "comment":
              prevItemComment = st.source.substring(1);
              break loop;
            default:
              break loop;
          }
        }
        if (prevItemComment) {
          let prev = coll.items[coll.items.length - 1];
          if (isPair(prev))
            prev = prev.value ?? prev.key;
          if (prev.comment)
            prev.comment += "\n" + prevItemComment;
          else
            prev.comment = prevItemComment;
          props.comment = props.comment.substring(prevItemComment.length + 1);
        }
      }
    }
    if (!isMap2 && !sep && !props.found) {
      const valueNode = value ? composeNode2(ctx, value, props, onError) : composeEmptyNode2(ctx, props.end, sep, null, props, onError);
      coll.items.push(valueNode);
      offset = valueNode.range[2];
      if (isBlock(value))
        onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
    } else {
      ctx.atKey = true;
      const keyStart = props.end;
      const keyNode = key2 ? composeNode2(ctx, key2, props, onError) : composeEmptyNode2(ctx, keyStart, start, null, props, onError);
      if (isBlock(key2))
        onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
      ctx.atKey = false;
      const valueProps = resolveProps(sep ?? [], {
        flow: fcName,
        indicator: "map-value-ind",
        next: value,
        offset: keyNode.range[2],
        onError,
        parentIndent: fc.indent,
        startOnNewline: false
      });
      if (valueProps.found) {
        if (!isMap2 && !props.found && ctx.options.strict) {
          if (sep)
            for (const st of sep) {
              if (st === valueProps.found)
                break;
              if (st.type === "newline") {
                onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                break;
              }
            }
          if (props.start < valueProps.found.offset - 1024)
            onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
        }
      } else if (value) {
        if ("source" in value && value.source?.[0] === ":")
          onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
        else
          onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
      }
      const valueNode = value ? composeNode2(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode2(ctx, valueProps.end, sep, null, valueProps, onError) : null;
      if (valueNode) {
        if (isBlock(value))
          onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
      } else if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += "\n" + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      if (isMap2) {
        const map2 = coll;
        if (mapIncludes(ctx, map2.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        map2.items.push(pair);
      } else {
        const map2 = new YAMLMap(ctx.schema);
        map2.flow = true;
        map2.items.push(pair);
        const endRange = (valueNode ?? keyNode).range;
        map2.range = [keyNode.range[0], endRange[1], endRange[2]];
        coll.items.push(map2);
      }
      offset = valueNode ? valueNode.range[2] : valueProps.end;
    }
  }
  const expectedEnd = isMap2 ? "}" : "]";
  const [ce, ...ee] = fc.end;
  let cePos = offset;
  if (ce?.source === expectedEnd)
    cePos = ce.offset + ce.source.length;
  else {
    const name = fcName[0].toUpperCase() + fcName.substring(1);
    const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
    onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
    if (ce && ce.source.length !== 1)
      ee.unshift(ce);
  }
  if (ee.length > 0) {
    const end = resolveEnd(ee, cePos, ctx.options.strict, onError);
    if (end.comment) {
      if (coll.comment)
        coll.comment += "\n" + end.comment;
      else
        coll.comment = end.comment;
    }
    coll.range = [fc.offset, cePos, end.offset];
  } else {
    coll.range = [fc.offset, cePos, cePos];
  }
  return coll;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/compose-collection.js
function resolveCollection(CN2, ctx, token, onError, tagName, tag) {
  const coll = token.type === "block-map" ? resolveBlockMap(CN2, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq(CN2, ctx, token, onError, tag) : resolveFlowCollection(CN2, ctx, token, onError, tag);
  const Coll = coll.constructor;
  if (tagName === "!" || tagName === Coll.tagName) {
    coll.tag = Coll.tagName;
    return coll;
  }
  if (tagName)
    coll.tag = tagName;
  return coll;
}
function composeCollection(CN2, ctx, token, props, onError) {
  const tagToken = props.tag;
  const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
  if (token.type === "block-seq") {
    const { anchor, newlineAfterProp: nl } = props;
    const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
    if (lastProp && (!nl || nl.offset < lastProp.offset)) {
      const message = "Missing newline after block sequence props";
      onError(lastProp, "MISSING_CHAR", message);
    }
  }
  const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
  if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.tagName && expType === "seq") {
    return resolveCollection(CN2, ctx, token, onError, tagName);
  }
  let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
  if (!tag) {
    const kt = ctx.schema.knownTags[tagName];
    if (kt?.collection === expType) {
      ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
      tag = kt;
    } else {
      if (kt) {
        onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
      } else {
        onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
      }
      return resolveCollection(CN2, ctx, token, onError, tagName);
    }
  }
  const coll = resolveCollection(CN2, ctx, token, onError, tagName, tag);
  const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
  const node = isNode(res) ? res : new Scalar(res);
  node.range = coll.range;
  node.tag = tagName;
  if (tag?.format)
    node.format = tag.format;
  return node;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-block-scalar.js
function resolveBlockScalar(ctx, scalar, onError) {
  const start = scalar.offset;
  const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
  if (!header)
    return { value: "", type: null, comment: "", range: [start, start, start] };
  const type = header.mode === ">" ? Scalar.BLOCK_FOLDED : Scalar.BLOCK_LITERAL;
  const lines2 = scalar.source ? splitLines(scalar.source) : [];
  let chompStart = lines2.length;
  for (let i = lines2.length - 1; i >= 0; --i) {
    const content = lines2[i][1];
    if (content === "" || content === "\r")
      chompStart = i;
    else
      break;
  }
  if (chompStart === 0) {
    const value2 = header.chomp === "+" && lines2.length > 0 ? "\n".repeat(Math.max(1, lines2.length - 1)) : "";
    let end2 = start + header.length;
    if (scalar.source)
      end2 += scalar.source.length;
    return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
  }
  let trimIndent = scalar.indent + header.indent;
  let offset = scalar.offset + header.length;
  let contentStart = 0;
  for (let i = 0; i < chompStart; ++i) {
    const [indent, content] = lines2[i];
    if (content === "" || content === "\r") {
      if (header.indent === 0 && indent.length > trimIndent)
        trimIndent = indent.length;
    } else {
      if (indent.length < trimIndent) {
        const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
        onError(offset + indent.length, "MISSING_CHAR", message);
      }
      if (header.indent === 0)
        trimIndent = indent.length;
      contentStart = i;
      if (trimIndent === 0 && !ctx.atRoot) {
        const message = "Block scalar values in collections must be indented";
        onError(offset, "BAD_INDENT", message);
      }
      break;
    }
    offset += indent.length + content.length + 1;
  }
  for (let i = lines2.length - 1; i >= chompStart; --i) {
    if (lines2[i][0].length > trimIndent)
      chompStart = i + 1;
  }
  let value = "";
  let sep = "";
  let prevMoreIndented = false;
  for (let i = 0; i < contentStart; ++i)
    value += lines2[i][0].slice(trimIndent) + "\n";
  for (let i = contentStart; i < chompStart; ++i) {
    let [indent, content] = lines2[i];
    offset += indent.length + content.length + 1;
    const crlf = content[content.length - 1] === "\r";
    if (crlf)
      content = content.slice(0, -1);
    if (content && indent.length < trimIndent) {
      const src = header.indent ? "explicit indentation indicator" : "first line";
      const message = `Block scalar lines must not be less indented than their ${src}`;
      onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
      indent = "";
    }
    if (type === Scalar.BLOCK_LITERAL) {
      value += sep + indent.slice(trimIndent) + content;
      sep = "\n";
    } else if (indent.length > trimIndent || content[0] === "	") {
      if (sep === " ")
        sep = "\n";
      else if (!prevMoreIndented && sep === "\n")
        sep = "\n\n";
      value += sep + indent.slice(trimIndent) + content;
      sep = "\n";
      prevMoreIndented = true;
    } else if (content === "") {
      if (sep === "\n")
        value += "\n";
      else
        sep = "\n";
    } else {
      value += sep + content;
      sep = " ";
      prevMoreIndented = false;
    }
  }
  switch (header.chomp) {
    case "-":
      break;
    case "+":
      for (let i = chompStart; i < lines2.length; ++i)
        value += "\n" + lines2[i][0].slice(trimIndent);
      if (value[value.length - 1] !== "\n")
        value += "\n";
      break;
    default:
      value += "\n";
  }
  const end = start + header.length + scalar.source.length;
  return { value, type, comment: header.comment, range: [start, end, end] };
}
function parseBlockScalarHeader({ offset, props }, strict, onError) {
  if (props[0].type !== "block-scalar-header") {
    onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
    return null;
  }
  const { source } = props[0];
  const mode = source[0];
  let indent = 0;
  let chomp = "";
  let error = -1;
  for (let i = 1; i < source.length; ++i) {
    const ch = source[i];
    if (!chomp && (ch === "-" || ch === "+"))
      chomp = ch;
    else {
      const n = Number(ch);
      if (!indent && n)
        indent = n;
      else if (error === -1)
        error = offset + i;
    }
  }
  if (error !== -1)
    onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
  let hasSpace = false;
  let comment = "";
  let length = source.length;
  for (let i = 1; i < props.length; ++i) {
    const token = props[i];
    switch (token.type) {
      case "space":
        hasSpace = true;
      // fallthrough
      case "newline":
        length += token.source.length;
        break;
      case "comment":
        if (strict && !hasSpace) {
          const message = "Comments must be separated from other tokens by white space characters";
          onError(token, "MISSING_CHAR", message);
        }
        length += token.source.length;
        comment = token.source.substring(1);
        break;
      case "error":
        onError(token, "UNEXPECTED_TOKEN", token.message);
        length += token.source.length;
        break;
      /* istanbul ignore next should not happen */
      default: {
        const message = `Unexpected token in block scalar header: ${token.type}`;
        onError(token, "UNEXPECTED_TOKEN", message);
        const ts = token.source;
        if (ts && typeof ts === "string")
          length += ts.length;
      }
    }
  }
  return { mode, indent, chomp, comment, length };
}
function splitLines(source) {
  const split = source.split(/\n( *)/);
  const first = split[0];
  const m = first.match(/^( *)/);
  const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
  const lines2 = [line0];
  for (let i = 1; i < split.length; i += 2)
    lines2.push([split[i], split[i + 1]]);
  return lines2;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/resolve-flow-scalar.js
function resolveFlowScalar(scalar, strict, onError) {
  const { offset, type, source, end } = scalar;
  let _type;
  let value;
  const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
  switch (type) {
    case "scalar":
      _type = Scalar.PLAIN;
      value = plainValue(source, _onError);
      break;
    case "single-quoted-scalar":
      _type = Scalar.QUOTE_SINGLE;
      value = singleQuotedValue(source, _onError);
      break;
    case "double-quoted-scalar":
      _type = Scalar.QUOTE_DOUBLE;
      value = doubleQuotedValue(source, _onError);
      break;
    /* istanbul ignore next should not happen */
    default:
      onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
      return {
        value: "",
        type: null,
        comment: "",
        range: [offset, offset + source.length, offset + source.length]
      };
  }
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, strict, onError);
  return {
    value,
    type: _type,
    comment: re.comment,
    range: [offset, valueEnd, re.offset]
  };
}
function plainValue(source, onError) {
  let badChar = "";
  switch (source[0]) {
    /* istanbul ignore next should not happen */
    case "	":
      badChar = "a tab character";
      break;
    case ",":
      badChar = "flow indicator character ,";
      break;
    case "%":
      badChar = "directive indicator character %";
      break;
    case "|":
    case ">": {
      badChar = `block scalar indicator ${source[0]}`;
      break;
    }
    case "@":
    case "`": {
      badChar = `reserved character ${source[0]}`;
      break;
    }
  }
  if (badChar)
    onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
  return foldLines(source);
}
function singleQuotedValue(source, onError) {
  if (source[source.length - 1] !== "'" || source.length === 1)
    onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
  return foldLines(source.slice(1, -1)).replace(/''/g, "'");
}
function foldLines(source) {
  let first, line2;
  try {
    first = new RegExp("(.*?)(?<![ 	])[ 	]*\r?\n", "sy");
    line2 = new RegExp("[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?\n", "sy");
  } catch {
    first = /(.*?)[ \t]*\r?\n/sy;
    line2 = /[ \t]*(.*?)[ \t]*\r?\n/sy;
  }
  let match = first.exec(source);
  if (!match)
    return source;
  let res = match[1];
  let sep = " ";
  let pos = first.lastIndex;
  line2.lastIndex = pos;
  while (match = line2.exec(source)) {
    if (match[1] === "") {
      if (sep === "\n")
        res += sep;
      else
        sep = "\n";
    } else {
      res += sep + match[1];
      sep = " ";
    }
    pos = line2.lastIndex;
  }
  const last = /[ \t]*(.*)/sy;
  last.lastIndex = pos;
  match = last.exec(source);
  return res + sep + (match?.[1] ?? "");
}
function doubleQuotedValue(source, onError) {
  let res = "";
  for (let i = 1; i < source.length - 1; ++i) {
    const ch = source[i];
    if (ch === "\r" && source[i + 1] === "\n")
      continue;
    if (ch === "\n") {
      const { fold, offset } = foldNewline(source, i);
      res += fold;
      i = offset;
    } else if (ch === "\\") {
      let next = source[++i];
      const cc = escapeCodes[next];
      if (cc)
        res += cc;
      else if (next === "\n") {
        next = source[i + 1];
        while (next === " " || next === "	")
          next = source[++i + 1];
      } else if (next === "\r" && source[i + 1] === "\n") {
        next = source[++i + 1];
        while (next === " " || next === "	")
          next = source[++i + 1];
      } else if (next === "x" || next === "u" || next === "U") {
        const length = { x: 2, u: 4, U: 8 }[next];
        res += parseCharCode(source, i + 1, length, onError);
        i += length;
      } else {
        const raw = source.substr(i - 1, 2);
        onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        res += raw;
      }
    } else if (ch === " " || ch === "	") {
      const wsStart = i;
      let next = source[i + 1];
      while (next === " " || next === "	")
        next = source[++i + 1];
      if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
        res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
    } else {
      res += ch;
    }
  }
  if (source[source.length - 1] !== '"' || source.length === 1)
    onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
  return res;
}
function foldNewline(source, offset) {
  let fold = "";
  let ch = source[offset + 1];
  while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
    if (ch === "\r" && source[offset + 2] !== "\n")
      break;
    if (ch === "\n")
      fold += "\n";
    offset += 1;
    ch = source[offset + 1];
  }
  if (!fold)
    fold = " ";
  return { fold, offset };
}
var escapeCodes = {
  "0": "\0",
  // null character
  a: "\x07",
  // bell character
  b: "\b",
  // backspace
  e: "\x1B",
  // escape character
  f: "\f",
  // form feed
  n: "\n",
  // line feed
  r: "\r",
  // carriage return
  t: "	",
  // horizontal tab
  v: "\v",
  // vertical tab
  N: "\x85",
  // Unicode next line
  _: "\xA0",
  // Unicode non-breaking space
  L: "\u2028",
  // Unicode line separator
  P: "\u2029",
  // Unicode paragraph separator
  " ": " ",
  '"': '"',
  "/": "/",
  "\\": "\\",
  "	": "	"
};
function parseCharCode(source, offset, length, onError) {
  const cc = source.substr(offset, length);
  const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
  const code = ok ? parseInt(cc, 16) : NaN;
  if (isNaN(code)) {
    const raw = source.substr(offset - 2, length + 2);
    onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
    return raw;
  }
  return String.fromCodePoint(code);
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/compose-scalar.js
function composeScalar(ctx, token, tagToken, onError) {
  const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar(ctx, token, onError) : resolveFlowScalar(token, ctx.options.strict, onError);
  const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
  let tag;
  if (ctx.options.stringKeys && ctx.atKey) {
    tag = ctx.schema[SCALAR];
  } else if (tagName)
    tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
  else if (token.type === "scalar")
    tag = findScalarTagByTest(ctx, value, token, onError);
  else
    tag = ctx.schema[SCALAR];
  let scalar;
  try {
    const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
    scalar = isScalar(res) ? res : new Scalar(res);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
    scalar = new Scalar(value);
  }
  scalar.range = range;
  scalar.source = value;
  if (type)
    scalar.type = type;
  if (tagName)
    scalar.tag = tagName;
  if (tag.format)
    scalar.format = tag.format;
  if (comment)
    scalar.comment = comment;
  return scalar;
}
function findScalarTagByName(schema4, value, tagName, tagToken, onError) {
  if (tagName === "!")
    return schema4[SCALAR];
  const matchWithTest = [];
  for (const tag of schema4.tags) {
    if (!tag.collection && tag.tag === tagName) {
      if (tag.default && tag.test)
        matchWithTest.push(tag);
      else
        return tag;
    }
  }
  for (const tag of matchWithTest)
    if (tag.test?.test(value))
      return tag;
  const kt = schema4.knownTags[tagName];
  if (kt && !kt.collection) {
    schema4.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
    return kt;
  }
  onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
  return schema4[SCALAR];
}
function findScalarTagByTest({ atKey, directives, schema: schema4 }, value, token, onError) {
  const tag = schema4.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema4[SCALAR];
  if (schema4.compat) {
    const compat = schema4.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema4[SCALAR];
    if (tag.tag !== compat.tag) {
      const ts = directives.tagString(tag.tag);
      const cs = directives.tagString(compat.tag);
      const msg = `Value may be parsed as either ${ts} or ${cs}`;
      onError(token, "TAG_RESOLVE_FAILED", msg, true);
    }
  }
  return tag;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/util-empty-scalar-position.js
function emptyScalarPosition(offset, before, pos) {
  if (before) {
    pos ?? (pos = before.length);
    for (let i = pos - 1; i >= 0; --i) {
      let st = before[i];
      switch (st.type) {
        case "space":
        case "comment":
        case "newline":
          offset -= st.source.length;
          continue;
      }
      st = before[++i];
      while (st?.type === "space") {
        offset += st.source.length;
        st = before[++i];
      }
      break;
    }
  }
  return offset;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/compose-node.js
var CN = { composeNode, composeEmptyNode };
function composeNode(ctx, token, props, onError) {
  const atKey = ctx.atKey;
  const { spaceBefore, comment, anchor, tag } = props;
  let node;
  let isSrcToken = true;
  switch (token.type) {
    case "alias":
      node = composeAlias(ctx, token, onError);
      if (anchor || tag)
        onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
      break;
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "block-scalar":
      node = composeScalar(ctx, token, tag, onError);
      if (anchor)
        node.anchor = anchor.source.substring(1);
      break;
    case "block-map":
    case "block-seq":
    case "flow-collection":
      node = composeCollection(CN, ctx, token, props, onError);
      if (anchor)
        node.anchor = anchor.source.substring(1);
      break;
    default: {
      const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
      onError(token, "UNEXPECTED_TOKEN", message);
      node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError);
      isSrcToken = false;
    }
  }
  if (anchor && node.anchor === "")
    onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  if (atKey && ctx.options.stringKeys && (!isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
    const msg = "With stringKeys, all keys must be strings";
    onError(tag ?? token, "NON_STRING_KEY", msg);
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    if (token.type === "scalar" && token.source === "")
      node.comment = comment;
    else
      node.commentBefore = comment;
  }
  if (ctx.options.keepSourceTokens && isSrcToken)
    node.srcToken = token;
  return node;
}
function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
  const token = {
    type: "scalar",
    offset: emptyScalarPosition(offset, before, pos),
    indent: -1,
    source: ""
  };
  const node = composeScalar(ctx, token, tag, onError);
  if (anchor) {
    node.anchor = anchor.source.substring(1);
    if (node.anchor === "")
      onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    node.comment = comment;
    node.range[2] = end;
  }
  return node;
}
function composeAlias({ options }, { offset, source, end }, onError) {
  const alias = new Alias(source.substring(1));
  if (alias.source === "")
    onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
  if (alias.source.endsWith(":"))
    onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, options.strict, onError);
  alias.range = [offset, valueEnd, re.offset];
  if (re.comment)
    alias.comment = re.comment;
  return alias;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/compose-doc.js
function composeDoc(options, directives, { offset, start, value, end }, onError) {
  const opts = Object.assign({ _directives: directives }, options);
  const doc = new Document(void 0, opts);
  const ctx = {
    atKey: false,
    atRoot: true,
    directives: doc.directives,
    options: doc.options,
    schema: doc.schema
  };
  const props = resolveProps(start, {
    indicator: "doc-start",
    next: value ?? end?.[0],
    offset,
    onError,
    parentIndent: 0,
    startOnNewline: true
  });
  if (props.found) {
    doc.directives.docStart = true;
    if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
      onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
  }
  doc.contents = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
  const contentEnd = doc.contents.range[2];
  const re = resolveEnd(end, contentEnd, false, onError);
  if (re.comment)
    doc.comment = re.comment;
  doc.range = [offset, contentEnd, re.offset];
  return doc;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/compose/composer.js
function getErrorPos(src) {
  if (typeof src === "number")
    return [src, src + 1];
  if (Array.isArray(src))
    return src.length === 2 ? src : [src[0], src[1]];
  const { offset, source } = src;
  return [offset, offset + (typeof source === "string" ? source.length : 1)];
}
function parsePrelude(prelude) {
  let comment = "";
  let atComment = false;
  let afterEmptyLine = false;
  for (let i = 0; i < prelude.length; ++i) {
    const source = prelude[i];
    switch (source[0]) {
      case "#":
        comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
        atComment = true;
        afterEmptyLine = false;
        break;
      case "%":
        if (prelude[i + 1]?.[0] !== "#")
          i += 1;
        atComment = false;
        break;
      default:
        if (!atComment)
          afterEmptyLine = true;
        atComment = false;
    }
  }
  return { comment, afterEmptyLine };
}
var Composer = class {
  constructor(options = {}) {
    this.doc = null;
    this.atDirectives = false;
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
    this.onError = (source, code, message, warning) => {
      const pos = getErrorPos(source);
      if (warning)
        this.warnings.push(new YAMLWarning(pos, code, message));
      else
        this.errors.push(new YAMLParseError(pos, code, message));
    };
    this.directives = new Directives({ version: options.version || "1.2" });
    this.options = options;
  }
  decorate(doc, afterDoc) {
    const { comment, afterEmptyLine } = parsePrelude(this.prelude);
    if (comment) {
      const dc = doc.contents;
      if (afterDoc) {
        doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
      } else if (afterEmptyLine || doc.directives.docStart || !dc) {
        doc.commentBefore = comment;
      } else if (isCollection(dc) && !dc.flow && dc.items.length > 0) {
        let it = dc.items[0];
        if (isPair(it))
          it = it.key;
        const cb = it.commentBefore;
        it.commentBefore = cb ? `${comment}
${cb}` : comment;
      } else {
        const cb = dc.commentBefore;
        dc.commentBefore = cb ? `${comment}
${cb}` : comment;
      }
    }
    if (afterDoc) {
      Array.prototype.push.apply(doc.errors, this.errors);
      Array.prototype.push.apply(doc.warnings, this.warnings);
    } else {
      doc.errors = this.errors;
      doc.warnings = this.warnings;
    }
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
  }
  /**
   * Current stream status information.
   *
   * Mostly useful at the end of input for an empty stream.
   */
  streamInfo() {
    return {
      comment: parsePrelude(this.prelude).comment,
      directives: this.directives,
      errors: this.errors,
      warnings: this.warnings
    };
  }
  /**
   * Compose tokens into documents.
   *
   * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
   * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
   */
  *compose(tokens, forceDoc = false, endOffset = -1) {
    for (const token of tokens)
      yield* this.next(token);
    yield* this.end(forceDoc, endOffset);
  }
  /** Advance the composer by one CST token. */
  *next(token) {
    switch (token.type) {
      case "directive":
        this.directives.add(token.source, (offset, message, warning) => {
          const pos = getErrorPos(token);
          pos[0] += offset;
          this.onError(pos, "BAD_DIRECTIVE", message, warning);
        });
        this.prelude.push(token.source);
        this.atDirectives = true;
        break;
      case "document": {
        const doc = composeDoc(this.options, this.directives, token, this.onError);
        if (this.atDirectives && !doc.directives.docStart)
          this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
        this.decorate(doc, false);
        if (this.doc)
          yield this.doc;
        this.doc = doc;
        this.atDirectives = false;
        break;
      }
      case "byte-order-mark":
      case "space":
        break;
      case "comment":
      case "newline":
        this.prelude.push(token.source);
        break;
      case "error": {
        const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
        const error = new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
        if (this.atDirectives || !this.doc)
          this.errors.push(error);
        else
          this.doc.errors.push(error);
        break;
      }
      case "doc-end": {
        if (!this.doc) {
          const msg = "Unexpected doc-end without preceding document";
          this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
          break;
        }
        this.doc.directives.docEnd = true;
        const end = resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
        this.decorate(this.doc, true);
        if (end.comment) {
          const dc = this.doc.comment;
          this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
        }
        this.doc.range[2] = end.offset;
        break;
      }
      default:
        this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
    }
  }
  /**
   * Call at end of input to yield any remaining document.
   *
   * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
   * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
   */
  *end(forceDoc = false, endOffset = -1) {
    if (this.doc) {
      this.decorate(this.doc, true);
      yield this.doc;
      this.doc = null;
    } else if (forceDoc) {
      const opts = Object.assign({ _directives: this.directives }, this.options);
      const doc = new Document(void 0, opts);
      if (this.atDirectives)
        this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
      doc.range = [0, endOffset, endOffset];
      this.decorate(doc, false);
      yield doc;
    }
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/parse/cst-visit.js
var BREAK2 = /* @__PURE__ */ Symbol("break visit");
var SKIP2 = /* @__PURE__ */ Symbol("skip children");
var REMOVE2 = /* @__PURE__ */ Symbol("remove item");
function visit2(cst, visitor) {
  if ("type" in cst && cst.type === "document")
    cst = { start: cst.start, value: cst.value };
  _visit(Object.freeze([]), cst, visitor);
}
visit2.BREAK = BREAK2;
visit2.SKIP = SKIP2;
visit2.REMOVE = REMOVE2;
visit2.itemAtPath = (cst, path) => {
  let item = cst;
  for (const [field, index] of path) {
    const tok = item?.[field];
    if (tok && "items" in tok) {
      item = tok.items[index];
    } else
      return void 0;
  }
  return item;
};
visit2.parentCollection = (cst, path) => {
  const parent = visit2.itemAtPath(cst, path.slice(0, -1));
  const field = path[path.length - 1][0];
  const coll = parent?.[field];
  if (coll && "items" in coll)
    return coll;
  throw new Error("Parent collection not found");
};
function _visit(path, item, visitor) {
  let ctrl = visitor(item, path);
  if (typeof ctrl === "symbol")
    return ctrl;
  for (const field of ["key", "value"]) {
    const token = item[field];
    if (token && "items" in token) {
      for (let i = 0; i < token.items.length; ++i) {
        const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK2)
          return BREAK2;
        else if (ci === REMOVE2) {
          token.items.splice(i, 1);
          i -= 1;
        }
      }
      if (typeof ctrl === "function" && field === "key")
        ctrl = ctrl(item, path);
    }
  }
  return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/parse/cst.js
var BOM = "\uFEFF";
var DOCUMENT = "";
var FLOW_END = "";
var SCALAR2 = "";
function tokenType(source) {
  switch (source) {
    case BOM:
      return "byte-order-mark";
    case DOCUMENT:
      return "doc-mode";
    case FLOW_END:
      return "flow-error-end";
    case SCALAR2:
      return "scalar";
    case "---":
      return "doc-start";
    case "...":
      return "doc-end";
    case "":
    case "\n":
    case "\r\n":
      return "newline";
    case "-":
      return "seq-item-ind";
    case "?":
      return "explicit-key-ind";
    case ":":
      return "map-value-ind";
    case "{":
      return "flow-map-start";
    case "}":
      return "flow-map-end";
    case "[":
      return "flow-seq-start";
    case "]":
      return "flow-seq-end";
    case ",":
      return "comma";
  }
  switch (source[0]) {
    case " ":
    case "	":
      return "space";
    case "#":
      return "comment";
    case "%":
      return "directive-line";
    case "*":
      return "alias";
    case "&":
      return "anchor";
    case "!":
      return "tag";
    case "'":
      return "single-quoted-scalar";
    case '"':
      return "double-quoted-scalar";
    case "|":
    case ">":
      return "block-scalar-header";
  }
  return null;
}

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/parse/lexer.js
function isEmpty(ch) {
  switch (ch) {
    case void 0:
    case " ":
    case "\n":
    case "\r":
    case "	":
      return true;
    default:
      return false;
  }
}
var hexDigits = new Set("0123456789ABCDEFabcdef");
var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
var flowIndicatorChars = new Set(",[]{}");
var invalidAnchorChars = new Set(" ,[]{}\n\r	");
var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
var Lexer = class {
  constructor() {
    this.atEnd = false;
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    this.buffer = "";
    this.flowKey = false;
    this.flowLevel = 0;
    this.indentNext = 0;
    this.indentValue = 0;
    this.lineEndPos = null;
    this.next = null;
    this.pos = 0;
  }
  /**
   * Generate YAML tokens from the `source` string. If `incomplete`,
   * a part of the last line may be left as a buffer for the next call.
   *
   * @returns A generator of lexical tokens
   */
  *lex(source, incomplete = false) {
    if (source) {
      if (typeof source !== "string")
        throw TypeError("source is not a string");
      this.buffer = this.buffer ? this.buffer + source : source;
      this.lineEndPos = null;
    }
    this.atEnd = !incomplete;
    let next = this.next ?? "stream";
    while (next && (incomplete || this.hasChars(1)))
      next = yield* this.parseNext(next);
  }
  atLineEnd() {
    let i = this.pos;
    let ch = this.buffer[i];
    while (ch === " " || ch === "	")
      ch = this.buffer[++i];
    if (!ch || ch === "#" || ch === "\n")
      return true;
    if (ch === "\r")
      return this.buffer[i + 1] === "\n";
    return false;
  }
  charAt(n) {
    return this.buffer[this.pos + n];
  }
  continueScalar(offset) {
    let ch = this.buffer[offset];
    if (this.indentNext > 0) {
      let indent = 0;
      while (ch === " ")
        ch = this.buffer[++indent + offset];
      if (ch === "\r") {
        const next = this.buffer[indent + offset + 1];
        if (next === "\n" || !next && !this.atEnd)
          return offset + indent + 1;
      }
      return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
    }
    if (ch === "-" || ch === ".") {
      const dt = this.buffer.substr(offset, 3);
      if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
        return -1;
    }
    return offset;
  }
  getLine() {
    let end = this.lineEndPos;
    if (typeof end !== "number" || end !== -1 && end < this.pos) {
      end = this.buffer.indexOf("\n", this.pos);
      this.lineEndPos = end;
    }
    if (end === -1)
      return this.atEnd ? this.buffer.substring(this.pos) : null;
    if (this.buffer[end - 1] === "\r")
      end -= 1;
    return this.buffer.substring(this.pos, end);
  }
  hasChars(n) {
    return this.pos + n <= this.buffer.length;
  }
  setNext(state) {
    this.buffer = this.buffer.substring(this.pos);
    this.pos = 0;
    this.lineEndPos = null;
    this.next = state;
    return null;
  }
  peek(n) {
    return this.buffer.substr(this.pos, n);
  }
  *parseNext(next) {
    switch (next) {
      case "stream":
        return yield* this.parseStream();
      case "line-start":
        return yield* this.parseLineStart();
      case "block-start":
        return yield* this.parseBlockStart();
      case "doc":
        return yield* this.parseDocument();
      case "flow":
        return yield* this.parseFlowCollection();
      case "quoted-scalar":
        return yield* this.parseQuotedScalar();
      case "block-scalar":
        return yield* this.parseBlockScalar();
      case "plain-scalar":
        return yield* this.parsePlainScalar();
    }
  }
  *parseStream() {
    let line2 = this.getLine();
    if (line2 === null)
      return this.setNext("stream");
    if (line2[0] === BOM) {
      yield* this.pushCount(1);
      line2 = line2.substring(1);
    }
    if (line2[0] === "%") {
      let dirEnd = line2.length;
      let cs = line2.indexOf("#");
      while (cs !== -1) {
        const ch = line2[cs - 1];
        if (ch === " " || ch === "	") {
          dirEnd = cs - 1;
          break;
        } else {
          cs = line2.indexOf("#", cs + 1);
        }
      }
      while (true) {
        const ch = line2[dirEnd - 1];
        if (ch === " " || ch === "	")
          dirEnd -= 1;
        else
          break;
      }
      const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
      yield* this.pushCount(line2.length - n);
      this.pushNewline();
      return "stream";
    }
    if (this.atLineEnd()) {
      const sp = yield* this.pushSpaces(true);
      yield* this.pushCount(line2.length - sp);
      yield* this.pushNewline();
      return "stream";
    }
    yield DOCUMENT;
    return yield* this.parseLineStart();
  }
  *parseLineStart() {
    const ch = this.charAt(0);
    if (!ch && !this.atEnd)
      return this.setNext("line-start");
    if (ch === "-" || ch === ".") {
      if (!this.atEnd && !this.hasChars(4))
        return this.setNext("line-start");
      const s = this.peek(3);
      if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
        yield* this.pushCount(3);
        this.indentValue = 0;
        this.indentNext = 0;
        return s === "---" ? "doc" : "stream";
      }
    }
    this.indentValue = yield* this.pushSpaces(false);
    if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
      this.indentNext = this.indentValue;
    return yield* this.parseBlockStart();
  }
  *parseBlockStart() {
    const [ch0, ch1] = this.peek(2);
    if (!ch1 && !this.atEnd)
      return this.setNext("block-start");
    if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
      const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
      this.indentNext = this.indentValue + 1;
      this.indentValue += n;
      return yield* this.parseBlockStart();
    }
    return "doc";
  }
  *parseDocument() {
    yield* this.pushSpaces(true);
    const line2 = this.getLine();
    if (line2 === null)
      return this.setNext("doc");
    let n = yield* this.pushIndicators();
    switch (line2[n]) {
      case "#":
        yield* this.pushCount(line2.length - n);
      // fallthrough
      case void 0:
        yield* this.pushNewline();
        return yield* this.parseLineStart();
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel = 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        return "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "doc";
      case '"':
      case "'":
        return yield* this.parseQuotedScalar();
      case "|":
      case ">":
        n += yield* this.parseBlockScalarHeader();
        n += yield* this.pushSpaces(true);
        yield* this.pushCount(line2.length - n);
        yield* this.pushNewline();
        return yield* this.parseBlockScalar();
      default:
        return yield* this.parsePlainScalar();
    }
  }
  *parseFlowCollection() {
    let nl, sp;
    let indent = -1;
    do {
      nl = yield* this.pushNewline();
      if (nl > 0) {
        sp = yield* this.pushSpaces(false);
        this.indentValue = indent = sp;
      } else {
        sp = 0;
      }
      sp += yield* this.pushSpaces(true);
    } while (nl + sp > 0);
    const line2 = this.getLine();
    if (line2 === null)
      return this.setNext("flow");
    if (indent !== -1 && indent < this.indentNext && line2[0] !== "#" || indent === 0 && (line2.startsWith("---") || line2.startsWith("...")) && isEmpty(line2[3])) {
      const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line2[0] === "]" || line2[0] === "}");
      if (!atFlowEndMarker) {
        this.flowLevel = 0;
        yield FLOW_END;
        return yield* this.parseLineStart();
      }
    }
    let n = 0;
    while (line2[n] === ",") {
      n += yield* this.pushCount(1);
      n += yield* this.pushSpaces(true);
      this.flowKey = false;
    }
    n += yield* this.pushIndicators();
    switch (line2[n]) {
      case void 0:
        return "flow";
      case "#":
        yield* this.pushCount(line2.length - n);
        return "flow";
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel += 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        this.flowKey = true;
        this.flowLevel -= 1;
        return this.flowLevel ? "flow" : "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "flow";
      case '"':
      case "'":
        this.flowKey = true;
        return yield* this.parseQuotedScalar();
      case ":": {
        const next = this.charAt(1);
        if (this.flowKey || isEmpty(next) || next === ",") {
          this.flowKey = false;
          yield* this.pushCount(1);
          yield* this.pushSpaces(true);
          return "flow";
        }
      }
      // fallthrough
      default:
        this.flowKey = false;
        return yield* this.parsePlainScalar();
    }
  }
  *parseQuotedScalar() {
    const quote = this.charAt(0);
    let end = this.buffer.indexOf(quote, this.pos + 1);
    if (quote === "'") {
      while (end !== -1 && this.buffer[end + 1] === "'")
        end = this.buffer.indexOf("'", end + 2);
    } else {
      while (end !== -1) {
        let n = 0;
        while (this.buffer[end - 1 - n] === "\\")
          n += 1;
        if (n % 2 === 0)
          break;
        end = this.buffer.indexOf('"', end + 1);
      }
    }
    const qb = this.buffer.substring(0, end);
    let nl = qb.indexOf("\n", this.pos);
    if (nl !== -1) {
      while (nl !== -1) {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = qb.indexOf("\n", cs);
      }
      if (nl !== -1) {
        end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
      }
    }
    if (end === -1) {
      if (!this.atEnd)
        return this.setNext("quoted-scalar");
      end = this.buffer.length;
    }
    yield* this.pushToIndex(end + 1, false);
    return this.flowLevel ? "flow" : "doc";
  }
  *parseBlockScalarHeader() {
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    let i = this.pos;
    while (true) {
      const ch = this.buffer[++i];
      if (ch === "+")
        this.blockScalarKeep = true;
      else if (ch > "0" && ch <= "9")
        this.blockScalarIndent = Number(ch) - 1;
      else if (ch !== "-")
        break;
    }
    return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
  }
  *parseBlockScalar() {
    let nl = this.pos - 1;
    let indent = 0;
    let ch;
    loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
      switch (ch) {
        case " ":
          indent += 1;
          break;
        case "\n":
          nl = i2;
          indent = 0;
          break;
        case "\r": {
          const next = this.buffer[i2 + 1];
          if (!next && !this.atEnd)
            return this.setNext("block-scalar");
          if (next === "\n")
            break;
        }
        // fallthrough
        default:
          break loop;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("block-scalar");
    if (indent >= this.indentNext) {
      if (this.blockScalarIndent === -1)
        this.indentNext = indent;
      else {
        this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
      }
      do {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = this.buffer.indexOf("\n", cs);
      } while (nl !== -1);
      if (nl === -1) {
        if (!this.atEnd)
          return this.setNext("block-scalar");
        nl = this.buffer.length;
      }
    }
    let i = nl + 1;
    ch = this.buffer[i];
    while (ch === " ")
      ch = this.buffer[++i];
    if (ch === "	") {
      while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
        ch = this.buffer[++i];
      nl = i - 1;
    } else if (!this.blockScalarKeep) {
      do {
        let i2 = nl - 1;
        let ch2 = this.buffer[i2];
        if (ch2 === "\r")
          ch2 = this.buffer[--i2];
        const lastChar = i2;
        while (ch2 === " ")
          ch2 = this.buffer[--i2];
        if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
          nl = i2;
        else
          break;
      } while (true);
    }
    yield SCALAR2;
    yield* this.pushToIndex(nl + 1, true);
    return yield* this.parseLineStart();
  }
  *parsePlainScalar() {
    const inFlow = this.flowLevel > 0;
    let end = this.pos - 1;
    let i = this.pos - 1;
    let ch;
    while (ch = this.buffer[++i]) {
      if (ch === ":") {
        const next = this.buffer[i + 1];
        if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
          break;
        end = i;
      } else if (isEmpty(ch)) {
        let next = this.buffer[i + 1];
        if (ch === "\r") {
          if (next === "\n") {
            i += 1;
            ch = "\n";
            next = this.buffer[i + 1];
          } else
            end = i;
        }
        if (next === "#" || inFlow && flowIndicatorChars.has(next))
          break;
        if (ch === "\n") {
          const cs = this.continueScalar(i + 1);
          if (cs === -1)
            break;
          i = Math.max(i, cs - 2);
        }
      } else {
        if (inFlow && flowIndicatorChars.has(ch))
          break;
        end = i;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("plain-scalar");
    yield SCALAR2;
    yield* this.pushToIndex(end + 1, true);
    return inFlow ? "flow" : "doc";
  }
  *pushCount(n) {
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos += n;
      return n;
    }
    return 0;
  }
  *pushToIndex(i, allowEmpty) {
    const s = this.buffer.slice(this.pos, i);
    if (s) {
      yield s;
      this.pos += s.length;
      return s.length;
    } else if (allowEmpty)
      yield "";
    return 0;
  }
  *pushIndicators() {
    switch (this.charAt(0)) {
      case "!":
        return (yield* this.pushTag()) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
      case "&":
        return (yield* this.pushUntil(isNotAnchorChar)) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
      case "-":
      // this is an error
      case "?":
      // this is an error outside flow collections
      case ":": {
        const inFlow = this.flowLevel > 0;
        const ch1 = this.charAt(1);
        if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
          if (!inFlow)
            this.indentNext = this.indentValue + 1;
          else if (this.flowKey)
            this.flowKey = false;
          return (yield* this.pushCount(1)) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
        }
      }
    }
    return 0;
  }
  *pushTag() {
    if (this.charAt(1) === "<") {
      let i = this.pos + 2;
      let ch = this.buffer[i];
      while (!isEmpty(ch) && ch !== ">")
        ch = this.buffer[++i];
      return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
    } else {
      let i = this.pos + 1;
      let ch = this.buffer[i];
      while (ch) {
        if (tagChars.has(ch))
          ch = this.buffer[++i];
        else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
          ch = this.buffer[i += 3];
        } else
          break;
      }
      return yield* this.pushToIndex(i, false);
    }
  }
  *pushNewline() {
    const ch = this.buffer[this.pos];
    if (ch === "\n")
      return yield* this.pushCount(1);
    else if (ch === "\r" && this.charAt(1) === "\n")
      return yield* this.pushCount(2);
    else
      return 0;
  }
  *pushSpaces(allowTabs) {
    let i = this.pos - 1;
    let ch;
    do {
      ch = this.buffer[++i];
    } while (ch === " " || allowTabs && ch === "	");
    const n = i - this.pos;
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos = i;
    }
    return n;
  }
  *pushUntil(test) {
    let i = this.pos;
    let ch = this.buffer[i];
    while (!test(ch))
      ch = this.buffer[++i];
    return yield* this.pushToIndex(i, false);
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/parse/line-counter.js
var LineCounter = class {
  constructor() {
    this.lineStarts = [];
    this.addNewLine = (offset) => this.lineStarts.push(offset);
    this.linePos = (offset) => {
      let low = 0;
      let high = this.lineStarts.length;
      while (low < high) {
        const mid = low + high >> 1;
        if (this.lineStarts[mid] < offset)
          low = mid + 1;
        else
          high = mid;
      }
      if (this.lineStarts[low] === offset)
        return { line: low + 1, col: 1 };
      if (low === 0)
        return { line: 0, col: offset };
      const start = this.lineStarts[low - 1];
      return { line: low, col: offset - start + 1 };
    };
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/parse/parser.js
function includesToken(list, type) {
  for (let i = 0; i < list.length; ++i)
    if (list[i].type === type)
      return true;
  return false;
}
function findNonEmptyIndex(list) {
  for (let i = 0; i < list.length; ++i) {
    switch (list[i].type) {
      case "space":
      case "comment":
      case "newline":
        break;
      default:
        return i;
    }
  }
  return -1;
}
function isFlowToken(token) {
  switch (token?.type) {
    case "alias":
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "flow-collection":
      return true;
    default:
      return false;
  }
}
function getPrevProps(parent) {
  switch (parent.type) {
    case "document":
      return parent.start;
    case "block-map": {
      const it = parent.items[parent.items.length - 1];
      return it.sep ?? it.start;
    }
    case "block-seq":
      return parent.items[parent.items.length - 1].start;
    /* istanbul ignore next should not happen */
    default:
      return [];
  }
}
function getFirstKeyStartProps(prev) {
  if (prev.length === 0)
    return [];
  let i = prev.length;
  loop: while (--i >= 0) {
    switch (prev[i].type) {
      case "doc-start":
      case "explicit-key-ind":
      case "map-value-ind":
      case "seq-item-ind":
      case "newline":
        break loop;
    }
  }
  while (prev[++i]?.type === "space") {
  }
  return prev.splice(i, prev.length);
}
function fixFlowSeqItems(fc) {
  if (fc.start.type === "flow-seq-start") {
    for (const it of fc.items) {
      if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
        if (it.key)
          it.value = it.key;
        delete it.key;
        if (isFlowToken(it.value)) {
          if (it.value.end)
            Array.prototype.push.apply(it.value.end, it.sep);
          else
            it.value.end = it.sep;
        } else
          Array.prototype.push.apply(it.start, it.sep);
        delete it.sep;
      }
    }
  }
}
var Parser = class {
  /**
   * @param onNewLine - If defined, called separately with the start position of
   *   each new line (in `parse()`, including the start of input).
   */
  constructor(onNewLine) {
    this.atNewLine = true;
    this.atScalar = false;
    this.indent = 0;
    this.offset = 0;
    this.onKeyLine = false;
    this.stack = [];
    this.source = "";
    this.type = "";
    this.lexer = new Lexer();
    this.onNewLine = onNewLine;
  }
  /**
   * Parse `source` as a YAML stream.
   * If `incomplete`, a part of the last line may be left as a buffer for the next call.
   *
   * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
   *
   * @returns A generator of tokens representing each directive, document, and other structure.
   */
  *parse(source, incomplete = false) {
    if (this.onNewLine && this.offset === 0)
      this.onNewLine(0);
    for (const lexeme of this.lexer.lex(source, incomplete))
      yield* this.next(lexeme);
    if (!incomplete)
      yield* this.end();
  }
  /**
   * Advance the parser by the `source` of one lexical token.
   */
  *next(source) {
    this.source = source;
    if (this.atScalar) {
      this.atScalar = false;
      yield* this.step();
      this.offset += source.length;
      return;
    }
    const type = tokenType(source);
    if (!type) {
      const message = `Not a YAML token: ${source}`;
      yield* this.pop({ type: "error", offset: this.offset, message, source });
      this.offset += source.length;
    } else if (type === "scalar") {
      this.atNewLine = false;
      this.atScalar = true;
      this.type = "scalar";
    } else {
      this.type = type;
      yield* this.step();
      switch (type) {
        case "newline":
          this.atNewLine = true;
          this.indent = 0;
          if (this.onNewLine)
            this.onNewLine(this.offset + source.length);
          break;
        case "space":
          if (this.atNewLine && source[0] === " ")
            this.indent += source.length;
          break;
        case "explicit-key-ind":
        case "map-value-ind":
        case "seq-item-ind":
          if (this.atNewLine)
            this.indent += source.length;
          break;
        case "doc-mode":
        case "flow-error-end":
          return;
        default:
          this.atNewLine = false;
      }
      this.offset += source.length;
    }
  }
  /** Call at end of input to push out any remaining constructions */
  *end() {
    while (this.stack.length > 0)
      yield* this.pop();
  }
  get sourceToken() {
    const st = {
      type: this.type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
    return st;
  }
  *step() {
    const top = this.peek(1);
    if (this.type === "doc-end" && top?.type !== "doc-end") {
      while (this.stack.length > 0)
        yield* this.pop();
      this.stack.push({
        type: "doc-end",
        offset: this.offset,
        source: this.source
      });
      return;
    }
    if (!top)
      return yield* this.stream();
    switch (top.type) {
      case "document":
        return yield* this.document(top);
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return yield* this.scalar(top);
      case "block-scalar":
        return yield* this.blockScalar(top);
      case "block-map":
        return yield* this.blockMap(top);
      case "block-seq":
        return yield* this.blockSequence(top);
      case "flow-collection":
        return yield* this.flowCollection(top);
      case "doc-end":
        return yield* this.documentEnd(top);
    }
    yield* this.pop();
  }
  peek(n) {
    return this.stack[this.stack.length - n];
  }
  *pop(error) {
    const token = error ?? this.stack.pop();
    if (!token) {
      const message = "Tried to pop an empty stack";
      yield { type: "error", offset: this.offset, source: "", message };
    } else if (this.stack.length === 0) {
      yield token;
    } else {
      const top = this.peek(1);
      if (token.type === "block-scalar") {
        token.indent = "indent" in top ? top.indent : 0;
      } else if (token.type === "flow-collection" && top.type === "document") {
        token.indent = 0;
      }
      if (token.type === "flow-collection")
        fixFlowSeqItems(token);
      switch (top.type) {
        case "document":
          top.value = token;
          break;
        case "block-scalar":
          top.props.push(token);
          break;
        case "block-map": {
          const it = top.items[top.items.length - 1];
          if (it.value) {
            top.items.push({ start: [], key: token, sep: [] });
            this.onKeyLine = true;
            return;
          } else if (it.sep) {
            it.value = token;
          } else {
            Object.assign(it, { key: token, sep: [] });
            this.onKeyLine = !it.explicitKey;
            return;
          }
          break;
        }
        case "block-seq": {
          const it = top.items[top.items.length - 1];
          if (it.value)
            top.items.push({ start: [], value: token });
          else
            it.value = token;
          break;
        }
        case "flow-collection": {
          const it = top.items[top.items.length - 1];
          if (!it || it.value)
            top.items.push({ start: [], key: token, sep: [] });
          else if (it.sep)
            it.value = token;
          else
            Object.assign(it, { key: token, sep: [] });
          return;
        }
        /* istanbul ignore next should not happen */
        default:
          yield* this.pop();
          yield* this.pop(token);
      }
      if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
        const last = token.items[token.items.length - 1];
        if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
          if (top.type === "document")
            top.end = last.start;
          else
            top.items.push({ start: last.start });
          token.items.splice(-1, 1);
        }
      }
    }
  }
  *stream() {
    switch (this.type) {
      case "directive-line":
        yield { type: "directive", offset: this.offset, source: this.source };
        return;
      case "byte-order-mark":
      case "space":
      case "comment":
      case "newline":
        yield this.sourceToken;
        return;
      case "doc-mode":
      case "doc-start": {
        const doc = {
          type: "document",
          offset: this.offset,
          start: []
        };
        if (this.type === "doc-start")
          doc.start.push(this.sourceToken);
        this.stack.push(doc);
        return;
      }
    }
    yield {
      type: "error",
      offset: this.offset,
      message: `Unexpected ${this.type} token in YAML stream`,
      source: this.source
    };
  }
  *document(doc) {
    if (doc.value)
      return yield* this.lineEnd(doc);
    switch (this.type) {
      case "doc-start": {
        if (findNonEmptyIndex(doc.start) !== -1) {
          yield* this.pop();
          yield* this.step();
        } else
          doc.start.push(this.sourceToken);
        return;
      }
      case "anchor":
      case "tag":
      case "space":
      case "comment":
      case "newline":
        doc.start.push(this.sourceToken);
        return;
    }
    const bv = this.startBlockValue(doc);
    if (bv)
      this.stack.push(bv);
    else {
      yield {
        type: "error",
        offset: this.offset,
        message: `Unexpected ${this.type} token in YAML document`,
        source: this.source
      };
    }
  }
  *scalar(scalar) {
    if (this.type === "map-value-ind") {
      const prev = getPrevProps(this.peek(2));
      const start = getFirstKeyStartProps(prev);
      let sep;
      if (scalar.end) {
        sep = scalar.end;
        sep.push(this.sourceToken);
        delete scalar.end;
      } else
        sep = [this.sourceToken];
      const map2 = {
        type: "block-map",
        offset: scalar.offset,
        indent: scalar.indent,
        items: [{ start, key: scalar, sep }]
      };
      this.onKeyLine = true;
      this.stack[this.stack.length - 1] = map2;
    } else
      yield* this.lineEnd(scalar);
  }
  *blockScalar(scalar) {
    switch (this.type) {
      case "space":
      case "comment":
      case "newline":
        scalar.props.push(this.sourceToken);
        return;
      case "scalar":
        scalar.source = this.source;
        this.atNewLine = true;
        this.indent = 0;
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        yield* this.pop();
        break;
      /* istanbul ignore next should not happen */
      default:
        yield* this.pop();
        yield* this.step();
    }
  }
  *blockMap(map2) {
    const it = map2.items[map2.items.length - 1];
    switch (this.type) {
      case "newline":
        this.onKeyLine = false;
        if (it.value) {
          const end = "end" in it.value ? it.value.end : void 0;
          const last = Array.isArray(end) ? end[end.length - 1] : void 0;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            map2.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          it.start.push(this.sourceToken);
        }
        return;
      case "space":
      case "comment":
        if (it.value) {
          map2.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          if (this.atIndentedComment(it.start, map2.indent)) {
            const prev = map2.items[map2.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              Array.prototype.push.apply(end, it.start);
              end.push(this.sourceToken);
              map2.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
    }
    if (this.indent >= map2.indent) {
      const atMapIndent = !this.onKeyLine && this.indent === map2.indent;
      const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
      let start = [];
      if (atNextItem && it.sep && !it.value) {
        const nl = [];
        for (let i = 0; i < it.sep.length; ++i) {
          const st = it.sep[i];
          switch (st.type) {
            case "newline":
              nl.push(i);
              break;
            case "space":
              break;
            case "comment":
              if (st.indent > map2.indent)
                nl.length = 0;
              break;
            default:
              nl.length = 0;
          }
        }
        if (nl.length >= 2)
          start = it.sep.splice(nl[1]);
      }
      switch (this.type) {
        case "anchor":
        case "tag":
          if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map2.items.push({ start });
            this.onKeyLine = true;
          } else if (it.sep) {
            it.sep.push(this.sourceToken);
          } else {
            it.start.push(this.sourceToken);
          }
          return;
        case "explicit-key-ind":
          if (!it.sep && !it.explicitKey) {
            it.start.push(this.sourceToken);
            it.explicitKey = true;
          } else if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map2.items.push({ start, explicitKey: true });
          } else {
            this.stack.push({
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken], explicitKey: true }]
            });
          }
          this.onKeyLine = true;
          return;
        case "map-value-ind":
          if (it.explicitKey) {
            if (!it.sep) {
              if (includesToken(it.start, "newline")) {
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              } else {
                const start2 = getFirstKeyStartProps(it.start);
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                });
              }
            } else if (it.value) {
              map2.items.push({ start: [], key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start, key: null, sep: [this.sourceToken] }]
              });
            } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
              const start2 = getFirstKeyStartProps(it.start);
              const key2 = it.key;
              const sep = it.sep;
              sep.push(this.sourceToken);
              delete it.key;
              delete it.sep;
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: start2, key: key2, sep }]
              });
            } else if (start.length > 0) {
              it.sep = it.sep.concat(start, this.sourceToken);
            } else {
              it.sep.push(this.sourceToken);
            }
          } else {
            if (!it.sep) {
              Object.assign(it, { key: null, sep: [this.sourceToken] });
            } else if (it.value || atNextItem) {
              map2.items.push({ start, key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: [], key: null, sep: [this.sourceToken] }]
              });
            } else {
              it.sep.push(this.sourceToken);
            }
          }
          this.onKeyLine = true;
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (atNextItem || it.value) {
            map2.items.push({ start, key: fs, sep: [] });
            this.onKeyLine = true;
          } else if (it.sep) {
            this.stack.push(fs);
          } else {
            Object.assign(it, { key: fs, sep: [] });
            this.onKeyLine = true;
          }
          return;
        }
        default: {
          const bv = this.startBlockValue(map2);
          if (bv) {
            if (bv.type === "block-seq") {
              if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                yield* this.pop({
                  type: "error",
                  offset: this.offset,
                  message: "Unexpected block-seq-ind on same line with key",
                  source: this.source
                });
                return;
              }
            } else if (atMapIndent) {
              map2.items.push({ start });
            }
            this.stack.push(bv);
            return;
          }
        }
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *blockSequence(seq2) {
    const it = seq2.items[seq2.items.length - 1];
    switch (this.type) {
      case "newline":
        if (it.value) {
          const end = "end" in it.value ? it.value.end : void 0;
          const last = Array.isArray(end) ? end[end.length - 1] : void 0;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            seq2.items.push({ start: [this.sourceToken] });
        } else
          it.start.push(this.sourceToken);
        return;
      case "space":
      case "comment":
        if (it.value)
          seq2.items.push({ start: [this.sourceToken] });
        else {
          if (this.atIndentedComment(it.start, seq2.indent)) {
            const prev = seq2.items[seq2.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              Array.prototype.push.apply(end, it.start);
              end.push(this.sourceToken);
              seq2.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
      case "anchor":
      case "tag":
        if (it.value || this.indent <= seq2.indent)
          break;
        it.start.push(this.sourceToken);
        return;
      case "seq-item-ind":
        if (this.indent !== seq2.indent)
          break;
        if (it.value || includesToken(it.start, "seq-item-ind"))
          seq2.items.push({ start: [this.sourceToken] });
        else
          it.start.push(this.sourceToken);
        return;
    }
    if (this.indent > seq2.indent) {
      const bv = this.startBlockValue(seq2);
      if (bv) {
        this.stack.push(bv);
        return;
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *flowCollection(fc) {
    const it = fc.items[fc.items.length - 1];
    if (this.type === "flow-error-end") {
      let top;
      do {
        yield* this.pop();
        top = this.peek(1);
      } while (top?.type === "flow-collection");
    } else if (fc.end.length === 0) {
      switch (this.type) {
        case "comma":
        case "explicit-key-ind":
          if (!it || it.sep)
            fc.items.push({ start: [this.sourceToken] });
          else
            it.start.push(this.sourceToken);
          return;
        case "map-value-ind":
          if (!it || it.value)
            fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            Object.assign(it, { key: null, sep: [this.sourceToken] });
          return;
        case "space":
        case "comment":
        case "newline":
        case "anchor":
        case "tag":
          if (!it || it.value)
            fc.items.push({ start: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            it.start.push(this.sourceToken);
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (!it || it.value)
            fc.items.push({ start: [], key: fs, sep: [] });
          else if (it.sep)
            this.stack.push(fs);
          else
            Object.assign(it, { key: fs, sep: [] });
          return;
        }
        case "flow-map-end":
        case "flow-seq-end":
          fc.end.push(this.sourceToken);
          return;
      }
      const bv = this.startBlockValue(fc);
      if (bv)
        this.stack.push(bv);
      else {
        yield* this.pop();
        yield* this.step();
      }
    } else {
      const parent = this.peek(2);
      if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
        yield* this.pop();
        yield* this.step();
      } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        fixFlowSeqItems(fc);
        const sep = fc.end.splice(1, fc.end.length);
        sep.push(this.sourceToken);
        const map2 = {
          type: "block-map",
          offset: fc.offset,
          indent: fc.indent,
          items: [{ start, key: fc, sep }]
        };
        this.onKeyLine = true;
        this.stack[this.stack.length - 1] = map2;
      } else {
        yield* this.lineEnd(fc);
      }
    }
  }
  flowScalar(type) {
    if (this.onNewLine) {
      let nl = this.source.indexOf("\n") + 1;
      while (nl !== 0) {
        this.onNewLine(this.offset + nl);
        nl = this.source.indexOf("\n", nl) + 1;
      }
    }
    return {
      type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
  }
  startBlockValue(parent) {
    switch (this.type) {
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return this.flowScalar(this.type);
      case "block-scalar-header":
        return {
          type: "block-scalar",
          offset: this.offset,
          indent: this.indent,
          props: [this.sourceToken],
          source: ""
        };
      case "flow-map-start":
      case "flow-seq-start":
        return {
          type: "flow-collection",
          offset: this.offset,
          indent: this.indent,
          start: this.sourceToken,
          items: [],
          end: []
        };
      case "seq-item-ind":
        return {
          type: "block-seq",
          offset: this.offset,
          indent: this.indent,
          items: [{ start: [this.sourceToken] }]
        };
      case "explicit-key-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        start.push(this.sourceToken);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, explicitKey: true }]
        };
      }
      case "map-value-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, key: null, sep: [this.sourceToken] }]
        };
      }
    }
    return null;
  }
  atIndentedComment(start, indent) {
    if (this.type !== "comment")
      return false;
    if (this.indent <= indent)
      return false;
    return start.every((st) => st.type === "newline" || st.type === "space");
  }
  *documentEnd(docEnd) {
    if (this.type !== "doc-mode") {
      if (docEnd.end)
        docEnd.end.push(this.sourceToken);
      else
        docEnd.end = [this.sourceToken];
      if (this.type === "newline")
        yield* this.pop();
    }
  }
  *lineEnd(token) {
    switch (this.type) {
      case "comma":
      case "doc-start":
      case "doc-end":
      case "flow-seq-end":
      case "flow-map-end":
      case "map-value-ind":
        yield* this.pop();
        yield* this.step();
        break;
      case "newline":
        this.onKeyLine = false;
      // fallthrough
      case "space":
      case "comment":
      default:
        if (token.end)
          token.end.push(this.sourceToken);
        else
          token.end = [this.sourceToken];
        if (this.type === "newline")
          yield* this.pop();
    }
  }
};

// ../../node_modules/.pnpm/yaml@2.8.2/node_modules/yaml/browser/dist/public-api.js
function parseOptions(options) {
  const prettyErrors = options.prettyErrors !== false;
  const lineCounter = options.lineCounter || prettyErrors && new LineCounter() || null;
  return { lineCounter, prettyErrors };
}
function parseDocument(source, options = {}) {
  const { lineCounter, prettyErrors } = parseOptions(options);
  const parser = new Parser(lineCounter?.addNewLine);
  const composer = new Composer(options);
  let doc = null;
  for (const _doc of composer.compose(parser.parse(source), true, source.length)) {
    if (!doc)
      doc = _doc;
    else if (doc.options.logLevel !== "silent") {
      doc.errors.push(new YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
      break;
    }
  }
  if (prettyErrors && lineCounter) {
    doc.errors.forEach(prettifyError(source, lineCounter));
    doc.warnings.forEach(prettifyError(source, lineCounter));
  }
  return doc;
}

// ../shared/src/knowledge-properties.ts
var NO_PROPERTIES = { owner: "", status: "", tags: [], summary: "", icon: "", cover: "" };
var PARTS = /^---\r?\n([\s\S]*?)\r?\n?---(?:\r?\n|$)((?:\r?\n)*)$/;
function yamlOf(frontMatter) {
  if (!frontMatter) return { yaml: "", after: "\n" };
  const m = PARTS.exec(frontMatter);
  return m ? { yaml: m[1], after: m[2] } : null;
}
function documentOf(frontMatter) {
  const parts = yamlOf(frontMatter);
  if (!parts) return null;
  const doc = parseDocument(parts.yaml);
  if (doc.errors.length > 0) return null;
  if (doc.contents !== null && !isMap(doc.contents)) return null;
  return doc;
}
var text = (value) => value === null || value === void 0 ? "" : typeof value === "object" ? "" : String(value).trim();
function readProperties(frontMatter) {
  const doc = documentOf(frontMatter);
  if (!doc) return null;
  const tags = doc.get("tags", true);
  const list = isSeq(tags) ? tags.items.map((item) => text(isScalar(item) ? item.value : item)) : isScalar(tags) ? text(tags.value).split(",") : [];
  return {
    owner: text(doc.get("owner")),
    status: text(doc.get("status")),
    tags: list.map((tag) => tag.trim()).filter(Boolean),
    summary: text(doc.get("summary")),
    icon: text(doc.get("icon")),
    cover: text(doc.get("cover"))
  };
}
function writeProperties(frontMatter, props) {
  const doc = documentOf(frontMatter);
  const parts = yamlOf(frontMatter);
  if (!doc || !parts) return frontMatter;
  const before = readProperties(frontMatter) ?? NO_PROPERTIES;
  if (doc.contents === null) doc.contents = doc.createNode({});
  const set2 = (key2, value) => {
    if (value.trim() === before[key2]) return;
    if (value.trim()) doc.set(key2, value.trim());
    else doc.delete(key2);
  };
  set2("owner", props.owner);
  set2("status", props.status);
  const tags = props.tags.map((tag) => tag.trim()).filter(Boolean);
  if (tags.join("\n") !== before.tags.join("\n")) {
    if (tags.length > 0) {
      const node = doc.createNode(tags);
      node.flow = true;
      doc.set("tags", node);
    } else {
      doc.delete("tags");
    }
  }
  set2("summary", props.summary);
  set2("icon", props.icon);
  set2("cover", props.cover);
  if (isMap(doc.contents) && doc.contents.items.length === 0 && !doc.commentBefore && !doc.contents.commentBefore) return "";
  return `---
${doc.toString({ lineWidth: 0, flowCollectionPadding: false })}---
${parts.after}`;
}
function parseOwner(owner) {
  const m = /^@\[([^\]]*)\]\(([^)\s]+)\)$/.exec(owner.trim());
  return m ? { id: m[2], name: m[1] } : { id: "", name: owner.trim() };
}
function ownerMention(id, name) {
  return `@[${name.replace(/[[\]]/g, "")}](${id})`;
}

// src/controls.tsx
import { Check, ChevronDown as ChevronDown2 } from "lucide-react";
import { Select as Primitive } from "radix-ui";
import { jsx as jsx9, jsxs as jsxs8 } from "react/jsx-runtime";
function Input({ className, ...props }) {
  return /* @__PURE__ */ jsx9(
    "input",
    {
      className: cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      ),
      ...props
    }
  );
}
function Select({ label, value, options, change, id, disabled, className }) {
  const selected = options.findIndex((option2) => option2.value === value);
  return /* @__PURE__ */ jsxs8(Primitive.Root, { value: selected < 0 ? "" : String(selected), disabled, onValueChange: (key2) => {
    const option2 = options[Number(key2)];
    if (option2) change(option2.value);
  }, children: [
    /* @__PURE__ */ jsxs8(
      Primitive.Trigger,
      {
        id,
        type: "button",
        "aria-label": label,
        className: cn(
          "inline-flex h-9 min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-background px-4 text-sm whitespace-nowrap transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          className
        ),
        children: [
          /* @__PURE__ */ jsx9("span", { className: "truncate", children: /* @__PURE__ */ jsx9(Primitive.Value, { placeholder: label }) }),
          /* @__PURE__ */ jsx9(Primitive.Icon, { children: /* @__PURE__ */ jsx9(ChevronDown2, { className: "size-4 shrink-0 text-muted-foreground" }) })
        ]
      }
    ),
    /* @__PURE__ */ jsx9(Primitive.Portal, { children: /* @__PURE__ */ jsx9("div", { className: "kui contents", children: /* @__PURE__ */ jsx9(Primitive.Content, { position: "popper", sideOffset: 5, className: "z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) rounded-lg border bg-card p-1 text-card-foreground shadow-lg", children: /* @__PURE__ */ jsx9(Primitive.Viewport, { className: "max-h-72 overflow-y-auto", children: options.map((option2, index) => /* @__PURE__ */ jsxs8(Primitive.Item, { value: String(index), disabled: option2.disabled, className: "relative rounded-md py-1.5 pr-8 pl-2.5 text-sm outline-none data-[disabled]:text-muted-foreground data-[highlighted]:bg-accent", children: [
      /* @__PURE__ */ jsx9(Primitive.ItemText, { children: option2.icon ? /* @__PURE__ */ jsxs8("span", { className: "flex min-w-0 items-center gap-2", children: [
        option2.icon,
        /* @__PURE__ */ jsx9("span", { className: "truncate", children: option2.label })
      ] }) : option2.label }),
      /* @__PURE__ */ jsx9(Primitive.ItemIndicator, { className: "absolute top-1/2 right-2 -translate-y-1/2", children: /* @__PURE__ */ jsx9(Check, { className: "size-4" }) })
    ] }, `${index}:${option2.value}`)) }) }) }) })
  ] });
}

// src/properties.tsx
import { jsx as jsx10, jsxs as jsxs9 } from "react/jsx-runtime";
function ownerName(members, owner) {
  const { id, name } = parseOwner(owner);
  const member = members.find((m) => m.userId === id);
  return member ? member.name || `@${member.handle}` : name;
}
var chip = "inline-flex h-7 max-w-full items-center gap-1.5 rounded-md px-2 text-sm";
var quiet = "h-8 w-full border-transparent bg-transparent px-2 shadow-none hover:bg-accent focus-visible:border-input focus-visible:bg-background";
function PropertiesRow({ members, properties }) {
  const t = useWords("properties");
  const { owner, status, tags, summary } = properties;
  if (!owner && !status && tags.length === 0 && !summary) return null;
  return /* @__PURE__ */ jsxs9("div", { className: "flex flex-col gap-1.5 text-sm", children: [
    (owner || status || tags.length > 0) && /* @__PURE__ */ jsxs9("div", { className: "-ml-2 flex flex-wrap items-center gap-1 text-muted-foreground", children: [
      owner && /* @__PURE__ */ jsxs9("span", { className: chip, title: t("owner"), children: [
        /* @__PURE__ */ jsx10(UserRound, { className: "size-3.5", "aria-hidden": true }),
        ownerName(members, owner)
      ] }),
      status && /* @__PURE__ */ jsxs9("span", { className: chip, title: t("status"), children: [
        /* @__PURE__ */ jsx10(CircleDot, { className: "size-3.5", "aria-hidden": true }),
        /* @__PURE__ */ jsx10("span", { className: "text-foreground", children: status })
      ] }),
      tags.length > 0 && /* @__PURE__ */ jsxs9("span", { className: chip, title: t("tags"), children: [
        /* @__PURE__ */ jsx10(Hash, { className: "size-3.5", "aria-hidden": true }),
        tags.join(" \xB7 ")
      ] })
    ] }),
    summary && /* @__PURE__ */ jsx10("p", { className: "leading-relaxed text-muted-foreground", children: summary })
  ] });
}
function PropertiesForm({ members, properties, onChange }) {
  const t = useWords("properties");
  const [added, setAdded] = useState4(/* @__PURE__ */ new Set());
  if (!properties) return /* @__PURE__ */ jsx10("p", { className: "rounded-lg border px-4 py-3 text-sm text-muted-foreground", children: t("unreadable") });
  const { id } = parseOwner(properties.owner);
  const known = members.some((m) => m.userId === id);
  const owners = [
    { value: "", label: t("noOwner") },
    ...properties.owner && !known ? [{ value: properties.owner, label: parseOwner(properties.owner).name || properties.owner }] : [],
    ...members.map((m) => ({ value: ownerMention(m.userId, m.name || m.handle), label: [m.name, `@${m.handle}`].filter(Boolean).join(" \xB7 ") }))
  ];
  const ownerValue = known ? owners.find((o) => parseOwner(o.value).id === id)?.value ?? properties.owner : properties.owner;
  const shows = (key2) => added.has(key2) || (key2 === "tags" ? properties.tags.length > 0 : !!properties[key2]);
  const missing = KEYS.filter((key2) => !shows(key2));
  const edit = (key2, label, Icon, field) => /* @__PURE__ */ jsxs9(Popover2.Root, { defaultOpen: added.has(key2) && !(key2 === "tags" ? properties.tags.length : properties[key2]), children: [
    /* @__PURE__ */ jsxs9(Popover2.Trigger, { className: cn(chip, "text-muted-foreground hover:bg-accent hover:text-foreground"), title: t(key2), children: [
      /* @__PURE__ */ jsx10(Icon, { className: "size-3.5", "aria-hidden": true }),
      label
    ] }),
    /* @__PURE__ */ jsx10(Popover2.Portal, { children: /* @__PURE__ */ jsx10("div", { className: "kui contents", children: /* @__PURE__ */ jsxs9(Popover2.Content, { align: "start", sideOffset: 4, className: "z-50 flex w-72 flex-col gap-1.5 rounded-lg border bg-card p-2 text-sm text-card-foreground shadow-lg", children: [
      /* @__PURE__ */ jsx10("span", { className: "px-1 text-xs text-muted-foreground", children: t(key2) }),
      field
    ] }) }) })
  ] }, key2);
  return /* @__PURE__ */ jsxs9("div", { className: "flex flex-col gap-1.5 text-sm", children: [
    /* @__PURE__ */ jsxs9("div", { className: "-ml-2 flex flex-wrap items-center gap-1", children: [
      shows("owner") && edit("owner", properties.owner ? /* @__PURE__ */ jsx10("span", { className: "text-foreground", children: ownerName(members, properties.owner) }) : t("noOwner"), UserRound, /* @__PURE__ */ jsx10(Select, { id: "knowledge-owner", label: t("owner"), value: ownerValue, options: owners, change: (owner) => onChange({ ...properties, owner }), className: "w-full" })),
      shows("status") && edit("status", /* @__PURE__ */ jsx10("span", { className: "text-foreground", children: properties.status || t("statusEmpty") }), CircleDot, /* @__PURE__ */ jsx10(Input, { id: "knowledge-status", autoFocus: true, value: properties.status, maxLength: 40, placeholder: t("statusPlaceholder"), onChange: (e) => onChange({ ...properties, status: e.target.value }) })),
      shows("tags") && edit("tags", properties.tags.length ? properties.tags.join(" \xB7 ") : t("tagsEmpty"), Hash, /* @__PURE__ */ jsx10(
        Input,
        {
          id: "knowledge-tags",
          autoFocus: true,
          defaultValue: properties.tags.join(", "),
          placeholder: t("tagsHint"),
          onChange: (e) => onChange({ ...properties, tags: e.target.value.split(/[,\uff0c]/).map((tag) => tag.trim()).filter(Boolean) })
        }
      )),
      missing.length > 0 && /* @__PURE__ */ jsxs9(DropdownMenu4.Root, { children: [
        /* @__PURE__ */ jsxs9(DropdownMenu4.Trigger, { className: cn(chip, "text-muted-foreground/70 hover:bg-accent hover:text-foreground"), children: [
          /* @__PURE__ */ jsx10(Plus2, { className: "size-3.5", "aria-hidden": true }),
          t("add")
        ] }),
        /* @__PURE__ */ jsx10(MenuPortal, { children: /* @__PURE__ */ jsx10(DropdownMenu4.Content, { align: "start", sideOffset: 4, className: "z-50 min-w-40 rounded-lg border bg-card p-1 text-sm text-card-foreground shadow-lg", children: missing.map((key2) => /* @__PURE__ */ jsx10(DropdownMenu4.Item, { onSelect: () => setAdded((was) => new Set(was).add(key2)), className: "rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-accent", children: t(key2) }, key2)) }) })
      ] })
    ] }),
    shows("summary") && /* @__PURE__ */ jsx10(
      Input,
      {
        id: "knowledge-summary",
        "aria-label": t("summary"),
        autoFocus: added.has("summary") && !properties.summary,
        value: properties.summary,
        maxLength: 200,
        placeholder: t("summaryPlaceholder"),
        onChange: (e) => onChange({ ...properties, summary: e.target.value }),
        className: cn(quiet, "-ml-2 text-muted-foreground")
      }
    )
  ] });
}
var KEYS = ["owner", "status", "tags", "summary"];

// src/outline.tsx
import { useEffect as useEffect3, useState as useState5 } from "react";
import { jsx as jsx11, jsxs as jsxs10 } from "react/jsx-runtime";
function headingsOf(body) {
  const out = [];
  let fenced = false;
  for (const line2 of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line2)) fenced = !fenced;
    const heading = fenced ? null : /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(line2);
    if (!heading) continue;
    const text2 = heading[2].replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`~]/g, "");
    out.push({ level: heading[1].length, text: text2, id: headingSlug(text2) });
  }
  return out;
}
function Outline({ headings, offset = 96, scroller, hash = true, className }) {
  const t = useWords("outline");
  const top = Math.min(...headings.map((h) => h.level));
  const [active, setActive] = useState5("");
  useEffect3(() => {
    let frame = 0;
    const find = () => {
      frame = 0;
      const from = scroller ? scroller.getBoundingClientRect().top : 0;
      let current = "";
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top - from <= offset) current = h.id;
      }
      setActive(current || headings[0]?.id || "");
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(find);
    };
    const target = scroller ?? window;
    find();
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      target.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [headings, offset, scroller]);
  return /* @__PURE__ */ jsxs10("nav", { "aria-label": t("label"), className: cn("flex flex-col gap-0.5 text-sm", className), children: [
    /* @__PURE__ */ jsx11("span", { className: "pb-2 text-xs text-muted-foreground", children: t("label") }),
    headings.map((h, i) => /* @__PURE__ */ jsx11(
      "a",
      {
        href: `#${encodeURIComponent(h.id)}`,
        "aria-current": h.id === active ? "location" : void 0,
        onClick: (e) => {
          const target = document.getElementById(h.id);
          if (!target) return;
          e.preventDefault();
          target.scrollIntoView({ block: "start", behavior: "smooth" });
          if (hash) window.history.replaceState(null, "", `#${encodeURIComponent(h.id)}`);
        },
        className: cn(
          "truncate rounded-md border-l-2 py-1 pr-2 hover:bg-accent hover:text-foreground",
          h.id === active ? "border-brand font-medium text-foreground" : "border-transparent text-muted-foreground"
        ),
        style: { paddingLeft: `${0.5 + (h.level - top) * 0.75}rem` },
        children: h.text
      },
      `${h.id}-${i}`
    ))
  ] });
}

// src/starter.tsx
import { Plus as Plus3 } from "lucide-react";
import { jsx as jsx12, jsxs as jsxs11 } from "react/jsx-runtime";
var STARTERS = ["faq", "handbook", "decision", "checklist"];
function useStarterDocuments() {
  const t = useWords("starter");
  return (starter, space) => {
    const title = starter === "blank" ? t("blankTitle") : t(`shapes.${starter}.title`);
    return [
      { title: t("guide.title"), text: t("guide.body", { space }) },
      { title, text: starter === "blank" ? `# ${title}
` : t(`shapes.${starter}.body`) }
    ];
  };
}
function SpaceStarter({ space, busy, onStart }) {
  const t = useWords("starter");
  const documents = useStarterDocuments();
  return /* @__PURE__ */ jsxs11("section", { className: "flex flex-col gap-5", children: [
    /* @__PURE__ */ jsxs11("div", { className: "flex max-w-2xl flex-col gap-1", children: [
      /* @__PURE__ */ jsx12("h2", { className: "text-base font-semibold", children: t("title") }),
      /* @__PURE__ */ jsx12("p", { className: "text-sm leading-relaxed text-muted-foreground", children: t("note") })
    ] }),
    /* @__PURE__ */ jsx12("ul", { className: "grid gap-3 sm:grid-cols-2", children: STARTERS.map((starter) => /* @__PURE__ */ jsx12("li", { children: /* @__PURE__ */ jsxs11("button", { type: "button", disabled: busy, onClick: () => onStart(documents(starter, space)), className: "flex h-full w-full flex-col gap-1 rounded-lg border px-4 py-3.5 text-left hover:bg-accent/50 disabled:opacity-60", children: [
      /* @__PURE__ */ jsx12("span", { className: "font-medium", children: t(`shapes.${starter}.name`) }),
      /* @__PURE__ */ jsx12("span", { className: "text-sm text-muted-foreground", children: t(`shapes.${starter}.about`) })
    ] }) }, starter)) }),
    /* @__PURE__ */ jsxs11("div", { className: "flex flex-wrap items-center gap-3", children: [
      /* @__PURE__ */ jsxs11(
        "button",
        {
          type: "button",
          disabled: busy,
          onClick: () => onStart(documents("blank", space)),
          className: "inline-flex h-8 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50",
          children: [
            /* @__PURE__ */ jsx12(Plus3, { className: "size-4", "aria-hidden": true }),
            t("blank")
          ]
        }
      ),
      /* @__PURE__ */ jsx12("span", { className: "text-xs text-muted-foreground", children: t("guideNote") })
    ] })
  ] });
}

// src/table.tsx
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState as useState6 } from "react";
import { jsx as jsx13, jsxs as jsxs12 } from "react/jsx-runtime";
function readRows(rows, members) {
  return rows.map((row) => {
    const properties = readProperties(row.frontMatter) ?? NO_PROPERTIES;
    return { row, properties, owner: properties.owner ? ownerName(members, properties.owner) : "" };
  });
}
function queryRows(rows, { words: words2, status, tag, sort }) {
  const q = words2.trim().toLocaleLowerCase();
  const value = (r, by) => by === "title" ? r.row.title : by === "owner" ? r.owner : by === "status" ? r.properties.status : by === "tags" ? r.properties.tags.join(", ") : r.row.updatedAt;
  return rows.filter((r) => (!status || r.properties.status === status) && (!tag || r.properties.tags.includes(tag))).filter((r) => !q || [r.row.title, r.owner, r.properties.status, r.properties.summary, ...r.properties.tags].some((v) => v.toLocaleLowerCase().includes(q))).sort((a, b) => {
    const x = value(a, sort.by);
    const y = value(b, sort.by);
    if (!x !== !y) return x ? -1 : 1;
    return (sort.down ? -1 : 1) * x.localeCompare(y);
  });
}
function KnowledgeTable({ heading, rows, members, error, link }) {
  const t = useWords("table");
  const tp = useWords("properties");
  const format = useFormat();
  const [words2, setWords] = useState6("");
  const [status, setStatus] = useState6("");
  const [tag, setTag] = useState6("");
  const [sort, setSort] = useState6({ by: "title", down: false });
  const read = readRows(rows ?? [], members);
  const statuses = [...new Set(read.map((r) => r.properties.status).filter(Boolean))].sort();
  const tags = [...new Set(read.flatMap((r) => r.properties.tags))].sort();
  const shown = queryRows(read, { words: words2, status, tag, sort });
  const header = (by, label) => /* @__PURE__ */ jsx13("th", { scope: "col", "aria-sort": sort.by === by ? sort.down ? "descending" : "ascending" : "none", className: "px-3 py-2 text-left font-medium", children: /* @__PURE__ */ jsxs12("button", { type: "button", onClick: () => setSort({ by, down: sort.by === by ? !sort.down : by === "updated" }), className: "flex items-center gap-1 hover:text-foreground", children: [
    label,
    sort.by === by && (sort.down ? /* @__PURE__ */ jsx13(ArrowDown, { className: "size-3.5", "aria-hidden": true }) : /* @__PURE__ */ jsx13(ArrowUp, { className: "size-3.5", "aria-hidden": true }))
  ] }) });
  return /* @__PURE__ */ jsxs12("div", { className: "flex flex-col gap-4", children: [
    /* @__PURE__ */ jsxs12("div", { className: "flex flex-col gap-1", children: [
      /* @__PURE__ */ jsx13("h1", { className: "text-lg font-semibold tracking-tight [overflow-wrap:anywhere]", children: heading }),
      /* @__PURE__ */ jsx13("p", { className: "text-sm text-muted-foreground", children: t("note") })
    ] }),
    /* @__PURE__ */ jsxs12("div", { className: "flex flex-wrap gap-2", children: [
      /* @__PURE__ */ jsx13(Input, { className: "w-full sm:w-56", type: "search", value: words2, onChange: (e) => setWords(e.target.value), placeholder: t("filter"), "aria-label": t("filter") }),
      statuses.length > 0 && /* @__PURE__ */ jsx13(Select, { label: tp("status"), value: status, options: [{ value: "", label: t("anyStatus") }, ...statuses.map((s) => ({ value: s, label: s }))], change: setStatus, className: "w-full sm:w-44" }),
      tags.length > 0 && /* @__PURE__ */ jsx13(Select, { label: tp("tags"), value: tag, options: [{ value: "", label: t("anyTag") }, ...tags.map((s) => ({ value: s, label: s }))], change: setTag, className: "w-full sm:w-44" })
    ] }),
    error ? /* @__PURE__ */ jsx13("p", { role: "alert", className: "text-sm text-destructive", children: error }) : null,
    rows && rows.length === 0 && /* @__PURE__ */ jsx13("p", { className: "text-sm text-muted-foreground", children: t("empty") }),
    read.length > 0 && /* @__PURE__ */ jsxs12("div", { className: "overflow-x-auto rounded-lg border", children: [
      /* @__PURE__ */ jsxs12("table", { className: "w-full min-w-[40rem] text-sm", children: [
        /* @__PURE__ */ jsx13("thead", { className: "border-b bg-muted/50 text-xs text-muted-foreground", children: /* @__PURE__ */ jsxs12("tr", { children: [
          header("title", t("title")),
          header("owner", tp("owner")),
          header("status", tp("status")),
          header("tags", tp("tags")),
          header("updated", t("updated"))
        ] }) }),
        /* @__PURE__ */ jsx13("tbody", { className: "divide-y", children: shown.map((r) => /* @__PURE__ */ jsxs12("tr", { className: "align-top", children: [
          /* @__PURE__ */ jsxs12("td", { className: "px-3 py-2", children: [
            link(r.row.id, r.row.title, "font-medium underline-offset-4 hover:underline"),
            r.properties.summary && /* @__PURE__ */ jsx13("p", { className: "mt-0.5 text-xs text-muted-foreground", children: r.properties.summary })
          ] }),
          /* @__PURE__ */ jsx13("td", { className: "px-3 py-2", children: r.owner }),
          /* @__PURE__ */ jsx13("td", { className: "px-3 py-2", children: r.properties.status && /* @__PURE__ */ jsx13("span", { className: "rounded-full border px-2 py-0.5 text-xs", children: r.properties.status }) }),
          /* @__PURE__ */ jsx13("td", { className: "px-3 py-2", children: /* @__PURE__ */ jsx13("span", { className: "flex flex-wrap gap-1", children: r.properties.tags.map((tagName) => /* @__PURE__ */ jsx13("button", { type: "button", onClick: () => setTag(tagName), className: cn("rounded-md bg-muted px-1.5 py-0.5 text-xs", tag === tagName && "ring-1 ring-ring"), children: tagName }, tagName)) }) }),
          /* @__PURE__ */ jsx13("td", { className: "px-3 py-2 whitespace-nowrap text-muted-foreground", children: format.relativeTime(new Date(r.row.updatedAt), /* @__PURE__ */ new Date()) })
        ] }, r.row.id)) })
      ] }),
      shown.length === 0 && /* @__PURE__ */ jsx13("p", { className: "px-3 py-3 text-sm text-muted-foreground", children: t("noMatch") })
    ] })
  ] });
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
  AvatarArt,
  KnowledgeDiff,
  KnowledgeEditor,
  KnowledgeInlineDiff,
  KnowledgeTable,
  KnowledgeUIProvider,
  MAX_ATTACHMENT,
  NO_PROPERTIES,
  Outline,
  PageIcon,
  PageTop,
  PropertiesForm,
  PropertiesRow,
  STARTERS,
  SpaceStarter,
  attachmentNameOf,
  attachmentNamesIn,
  configureKnowledgeUI,
  coverLook,
  fillTemplate,
  findDocument,
  folderPaths,
  headingSlug,
  headingsOf,
  isAttachmentName,
  isImageName,
  nestSpace,
  ownerMention,
  ownerName,
  parseOwner,
  parseWikiTarget,
  pastedName,
  planSave,
  queryRows,
  readProperties,
  readRows,
  readableLine,
  resolveWikiLink,
  splitFrontMatter,
  splitLeadingTitle,
  suggestAttachmentName,
  useStarterDocuments,
  writeProperties
};
