import type MarkdownIt from "markdown-it";
import type Token from "markdown-it/lib/token.mjs";
import type StateBlock from "markdown-it/lib/rules_block/state_block.mjs";
import type StateInline from "markdown-it/lib/rules_inline/state_inline.mjs";

interface BBCodeTagInfo {
  tag: string;
  closing?: boolean;
  length: number;
  attrs?: Record<string, string>;
  rule?: BBCodeRule;
}

interface BBCodeCloseTag extends BBCodeTagInfo {
  line?: number;
  block?: boolean;
  start?: number;
}

interface BBCodeRule {
  tag: string;
  wrap?: string;
  replace?: (
    state: StateInline | StateBlock,
    info: BBCodeTagInfo,
    content: string,
  ) => boolean;
  before?: (state: StateBlock, info: BBCodeTagInfo) => void;
  after?: (state: StateBlock) => void;
}

interface BBCodeRuleEntry {
  name: string;
  rule: BBCodeRule;
}

class BBCodeRuler {
  private rules: BBCodeRuleEntry[] = [];
  private cache: Map<string, BBCodeRuleEntry> | null = null;

  push(name: string, rule: BBCodeRule) {
    this.rules.push({ name, rule });
    this.cache = null;
  }

  getRuleForTag(tag: string) {
    if (!this.cache) {
      this.cache = new Map();
      for (let index = this.rules.length - 1; index >= 0; index--) {
        const entry = this.rules[index];
        this.cache.set(entry.rule.tag, entry);
      }
    }
    return this.cache.get(tag);
  }
}

type BBCodeMarkdown = MarkdownIt & {
  block: MarkdownIt["block"] & { bbcode: BBCodeRuler };
  inline: MarkdownIt["inline"] & { bbcode: BBCodeRuler };
};

interface BBCodeDelimiter {
  bbInfo: BBCodeTagInfo;
  marker: string;
  open: boolean;
  close: boolean;
  token: number;
  level: number;
  end: number;
}

const QUOTATION_MARKS = ['""', "''", "«»", "“”", "””", "‘’", "„“", "‚’", "‹›"];

const QUOTATION_MARKS_PATTERN = QUOTATION_MARKS.join("");

const QUOTATION_MARKS_NO_MATCH = QUOTATION_MARKS.map(
  ([open, close]) => open + "[^" + close + "]+" + close,
).join("|");

const QUOTATION_MARKS_WITH_MATCH = QUOTATION_MARKS.map(
  ([open, close]) => open + "([^" + close + "]+)" + close,
).join("|");

const BBCODE_CLOSING_TAG_REGEXP = /^\[\/([-\w]+)\]/i;

const BBCODE_QUOTE_OR_DETAILS_TAG_REGEXP = new RegExp(
  "^\\[(quote|details)=(\\s*[^" + QUOTATION_MARKS_PATTERN + "].+?)\\]",
  "i",
);

const BBCODE_TAG_REGEXP = new RegExp(
  "\\[(?:(?:[-\\w]+(?:=(?:" +
    QUOTATION_MARKS_NO_MATCH +
    "|[^\\s\\]]+))?)+\\s*)+",
  "i",
);

const BBCODE_ATTR_REGEXP = new RegExp(
  "([-\\w]+)(?:=(?:" + QUOTATION_MARKS_WITH_MATCH + "|([^\\s\\]]+)))?",
  "gi",
);

function isWhiteSpaceCode(code: number) {
  return (
    code === 0x20 ||
    code === 0x09 ||
    code === 0x0a ||
    code === 0x0d ||
    code === 0x0b ||
    code === 0x0c
  );
}

function trailingSpaceOnly(src: string, start: number, max: number) {
  for (let index = start; index < max; index++) {
    const code = src.charCodeAt(index);
    if (code === 0x0a) return true;
    if (!isWhiteSpaceCode(code)) return false;
  }
  return true;
}

export function parseBBCodeTag(
  src: string,
  start: number,
  max: number,
  multiline = false,
): BBCodeTagInfo | null {
  let match: RegExpExecArray | null;
  const text = src.slice(start, max);

  match = BBCODE_CLOSING_TAG_REGEXP.exec(text);
  if (match && match[0] && match[1]) {
    if (multiline && !trailingSpaceOnly(src, start + match[0].length, max)) {
      return null;
    }
    return {
      tag: match[1].toLowerCase(),
      closing: true,
      length: match[0].length,
    };
  }

  match = BBCODE_QUOTE_OR_DETAILS_TAG_REGEXP.exec(text);
  if (match && match[0] && match[1] && match[2]) {
    if (multiline && !trailingSpaceOnly(src, start + match[0].length, max)) {
      return null;
    }
    return {
      tag: match[1].toLowerCase(),
      length: match[0].length,
      attrs: { _default: match[2] },
    };
  }

  match = BBCODE_TAG_REGEXP.exec(text);
  const bbcode = match ? match[0] : null;
  if (!bbcode) return null;
  if (text.length <= bbcode.length || text[bbcode.length] !== "]") {
    return null;
  }

  let tag = "";
  const attrs: Record<string, string> = {};
  BBCODE_ATTR_REGEXP.lastIndex = 0;
  while ((match = BBCODE_ATTR_REGEXP.exec(bbcode))) {
    const [, key, ...values] = match;
    const value = values.find(Boolean);
    if (!key) return null;

    if (!tag) {
      tag = key.toLowerCase();
      if (match.index === 1) {
        if (value) attrs._default = value.trim();
      } else {
        return null;
      }
    } else {
      attrs[key] = value?.trim() || "";
    }
  }

  if (!tag) return null;
  if (multiline && !trailingSpaceOnly(src, start + bbcode.length + 1, max)) {
    return null;
  }

  return {
    tag,
    length: bbcode.length + 1,
    attrs: Object.keys(attrs).length ? attrs : undefined,
  };
}

function findBlockCloseTag(
  state: StateBlock,
  openTag: BBCodeTagInfo,
  startLine: number,
  endLine: number,
): BBCodeCloseTag | undefined {
  let nesting = 0;
  let line = startLine - 1;

  for (;;) {
    line++;
    if (line >= endLine) return undefined;

    const start = state.bMarks[line] + state.tShift[line];
    const max = state.eMarks[line];

    if (start < max && state.sCount[line] < state.blkIndent) {
      break;
    }

    if (state.src.charCodeAt(start) !== 0x5b) continue;
    if (state.sCount[line] - state.blkIndent >= 4) continue;

    const closeTag: BBCodeCloseTag | null = parseBBCodeTag(
      state.src,
      start,
      max,
      true,
    );
    if (closeTag && closeTag.closing && closeTag.tag === openTag.tag) {
      if (nesting === 0) {
        closeTag.line = line;
        closeTag.block = true;
        return closeTag;
      }
      nesting--;
      continue;
    }

    if (closeTag && !closeTag.closing && closeTag.tag === openTag.tag) {
      nesting++;
    }
  }
}

function findInlineCloseTag(
  state: StateBlock,
  openTag: BBCodeTagInfo,
  start: number,
  max: number,
): BBCodeCloseTag | undefined {
  let possibleTag = false;

  for (let index = max - 1; index > start; index--) {
    if (!possibleTag) {
      if (state.src.charCodeAt(index) === 0x5d) {
        possibleTag = true;
        continue;
      }
      if (!isWhiteSpaceCode(state.src.charCodeAt(index))) break;
      continue;
    }

    if (state.src.charCodeAt(index) === 0x5b) {
      const closeTag: BBCodeCloseTag | null = parseBBCodeTag(
        state.src,
        index,
        max,
      );
      if (closeTag && closeTag.closing && closeTag.tag === openTag.tag) {
        closeTag.start = index;
        return closeTag;
      }
    }
  }
  return undefined;
}

function applyBBCode(
  state: StateBlock,
  startLine: number,
  endLine: number,
  silent: boolean,
  md: MarkdownIt,
) {
  const start = state.bMarks[startLine] + state.tShift[startLine];
  const max = state.eMarks[startLine];

  if (state.src.charCodeAt(start) !== 0x5b) return false;

  const info = parseBBCodeTag(state.src, start, max);
  if (!info || info.closing) return false;

  const engine = md as BBCodeMarkdown;
  const ruleInfo = engine.block.bbcode.getRuleForTag(info.tag);
  if (!ruleInfo) return false;
  const rule = ruleInfo.rule;

  if (silent) return true;

  let closeTag = findInlineCloseTag(state, info, start + info.length, max);

  if (!closeTag) {
    if (!trailingSpaceOnly(state.src, start + info.length, max)) {
      return false;
    }
    closeTag = findBlockCloseTag(state, info, startLine + 1, endLine);
  }

  if (!closeTag) return false;
  if (closeTag.start === undefined) {
    if (!closeTag.block) return false;
  } else if (closeTag.start + closeTag.length < max) {
    return false;
  }

  const nextLine = closeTag.line ?? startLine;
  const oldParent = state.parentType;
  const oldLineMax = state.lineMax;
  state.lineMax = nextLine;

  if (rule.replace) {
    const content =
      startLine === nextLine
        ? state.src.slice(start + info.length, closeTag.start)
        : state.getLines(startLine + 1, nextLine, 0, false);
    if (!rule.replace(state, info, content)) {
      state.lineMax = oldLineMax;
      return false;
    }
  } else {
    if (rule.before) rule.before(state, info);

    if (rule.wrap) {
      const split = rule.wrap.split(".");
      const wrapTag = split[0];
      const className = split.slice(1).join(" ");
      const token = state.push("wrap_bbcode", wrapTag, 1);
      if (className) token.attrs = [["class", className]];
    }

    const lastToken = state.tokens[state.tokens.length - 1];
    lastToken.map = [startLine, nextLine];

    if (closeTag.block) {
      state.md.block.tokenize(state, startLine + 1, nextLine);
    } else {
      const paragraphOpen = state.push("paragraph_open", "p", 1);
      paragraphOpen.map = [startLine, startLine];

      const inline = state.push("inline", "", 0);
      inline.children = [];
      inline.map = [startLine, startLine];
      inline.content = state.src.slice(start + info.length, closeTag.start);

      const paragraphClose = state.push("paragraph_close", "p", -1);
      paragraphClose.map = [startLine, startLine];
    }

    if (rule.wrap) {
      state.push("wrap_bbcode", rule.wrap.split(".")[0], -1);
    }

    if (rule.after) rule.after(state);
  }

  state.parentType = oldParent;
  state.lineMax = oldLineMax;
  state.line = nextLine + 1;
  return true;
}

function tokenizeBBCode(
  state: StateInline,
  silent: boolean,
  ruler: BBCodeRuler,
) {
  const pos = state.pos;

  if (silent || state.src.charCodeAt(pos) !== 0x5b) return false;

  const tagInfo = parseBBCodeTag(state.src, pos, state.posMax);
  if (!tagInfo) return false;

  const ruleInfo = ruler.getRuleForTag(tagInfo.tag);
  if (!ruleInfo) return false;
  const rule = ruleInfo.rule;

  if (rule.replace) {
    if (tagInfo.closing) return false;

    const closeTag = "[/" + tagInfo.tag + "]";
    let found = false;
    let index = pos + tagInfo.length;

    for (; index <= state.posMax - closeTag.length; index++) {
      if (
        state.src.charCodeAt(index) === 0x5b &&
        state.src.slice(index, index + closeTag.length).toLowerCase() ===
          closeTag
      ) {
        found = true;
        break;
      }
    }

    if (!found) return false;

    const content = state.src.slice(pos + tagInfo.length, index);
    if (!rule.replace(state, tagInfo, content)) return false;

    state.pos = index + closeTag.length;
    return true;
  }

  tagInfo.rule = rule;

  if (
    tagInfo.closing &&
    state.tokens[state.tokens.length - 1]?.meta === "bbcode"
  ) {
    state.push("text", "", 0);
  }

  const token = state.push("text", "", 0);
  token.content = state.src.slice(pos, pos + tagInfo.length);
  token.meta = "bbcode";

  (state.delimiters as unknown as BBCodeDelimiter[]).push({
    bbInfo: tagInfo,
    marker: "bb" + tagInfo.tag,
    open: !tagInfo.closing,
    close: !!tagInfo.closing,
    token: state.tokens.length - 1,
    level: state.level,
    end: -1,
  });

  state.pos = pos + tagInfo.length;
  return true;
}

function processBBCode(state: StateInline) {
  const delimiters = state.delimiters as unknown as BBCodeDelimiter[];

  for (let index = 0; index < delimiters.length - 1; index++) {
    const startDelim = delimiters[index];
    const tagInfo = startDelim.bbInfo;
    if (!tagInfo || startDelim.end === -1) continue;

    const endDelim = delimiters[startDelim.end];
    const rule = tagInfo.rule;
    if (!endDelim || !rule?.wrap) continue;

    const startToken = state.tokens[startDelim.token];
    const endToken = state.tokens[endDelim.token];
    if (!startToken || !endToken) continue;

    const split = rule.wrap.split(".");
    const tag = split[0];
    const className = split.slice(1).join(" ");

    startToken.type = "bbcode_" + tagInfo.tag + "_open";
    startToken.tag = tag;
    if (className) startToken.attrs = [["class", className]];
    startToken.nesting = 1;
    startToken.markup = startToken.content;
    startToken.content = "";

    endToken.type = "bbcode_" + tagInfo.tag + "_close";
    endToken.tag = tag;
    endToken.nesting = -1;
    endToken.markup = endToken.content;
    endToken.content = "";
  }

  return false;
}

function replaceInlineCode(
  state: StateInline | StateBlock,
  _info: BBCodeTagInfo,
  content: string,
) {
  const token = state.push("code_inline", "code", 0);
  token.content = content;
  return true;
}

function replaceCodeBlock(
  state: StateInline | StateBlock,
  _info: BBCodeTagInfo,
  content: string,
) {
  const token = state.push("fence", "code", 0);
  token.info = "";
  token.content = content;
  return true;
}

function replaceUrl(
  state: StateInline | StateBlock,
  info: BBCodeTagInfo,
  content: string,
) {
  const tokens: Token[] = [];
  state.md.inline.parse(content, state.md, state.env, tokens);

  let url = info.attrs?._default ?? "";
  if (!url) {
    for (const token of tokens) {
      if (token.type === "link_open") {
        const href = token.attrGet("href");
        if (href) {
          url = href;
          break;
        }
      }
      if (token.type === "text") {
        url = token.content;
        break;
      }
    }
  }

  if (state.md.linkify) {
    let match = null;
    if (url && !url.includes(" ")) {
      match =
        state.md.linkify.matchAtStart(url) ??
        state.md.linkify.matchAtStart("https://" + url);
    }
    url = match?.url ?? "";
  } else if (!/^https?:\/\//i.test(url)) {
    url = url ? "https://" + url : "";
  }

  if (url) {
    const open = state.push("link_open", "a", 1);
    open.attrs = [["href", url]];
  }

  for (const token of tokens) {
    if (token.type !== "link_open" && token.type !== "link_close") {
      state.tokens.push(token);
    }
  }

  if (url) {
    state.push("link_close", "a", -1);
  }

  return true;
}

function replaceEmail(
  state: StateInline | StateBlock,
  info: BBCodeTagInfo,
  content: string,
) {
  const email = info.attrs?._default || content;
  const open = state.push("link_open", "a", 1);
  open.attrs = [["href", "mailto:" + email]];

  const text = state.push("text", "", 0);
  text.content = content;

  state.push("link_close", "a", -1);
  return true;
}

function replaceImage(
  state: StateInline | StateBlock,
  _info: BBCodeTagInfo,
  content: string,
) {
  const token = state.push("image", "img", 0);
  token.attrs = [
    ["src", content.trim()],
    ["alt", ""],
  ];
  token.children = [];
  return true;
}

function quoteMetadata(value?: string) {
  const metadata: { author?: string; topic?: number; post?: number } = {};
  if (!value) return metadata;

  const parts = value.split(/,\s*/);
  metadata.author = parts[0]?.trim() || undefined;

  for (const part of parts) {
    if (part.startsWith("username:")) {
      metadata.author = part.slice("username:".length).trim() || undefined;
      continue;
    }
    const match = /^(topic|post):\s*(\d+)$/.exec(part);
    if (!match) continue;
    const id = Number(match[2]);
    if (!Number.isSafeInteger(id) || id < 1) continue;
    if (match[1] === "topic") metadata.topic = id;
    else metadata.post = id;
  }

  return metadata;
}

function quoteSourceHref(topic?: number, post?: number) {
  if (topic !== undefined && post !== undefined)
    return `/post/${topic}/${post}`;
  if (topic !== undefined) return `/post/${topic}`;
  if (post !== undefined) return `/comment/${post}`;
  return undefined;
}

function beforeQuote(state: StateBlock, info: BBCodeTagInfo) {
  const blockquote = state.push("blockquote_open", "blockquote", 1);
  blockquote.attrs = [["class", "bbcode-quote"]];

  const metadata = quoteMetadata(info.attrs?._default);
  const sourceHref = quoteSourceHref(metadata.topic, metadata.post);
  if (metadata.author || sourceHref) {
    const authorLine = state.push("div_open", "div", 1);
    authorLine.attrs = [["class", "bbcode-quote-author"]];

    if (metadata.author) {
      const profile = state.push("link_open", "a", 1);
      profile.attrs = [
        ["href", `/u/${encodeURIComponent(metadata.author)}`],
        ["class", "user-link"],
      ];

      const author = state.push("text", "", 0);
      author.content = metadata.author;

      state.push("link_close", "a", -1);
    }

    if (sourceHref) {
      const source = state.push("link_open", "a", 1);
      source.attrs = [
        ["href", sourceHref],
        ["class", "bbcode-quote-source"],
        ["title", "Permalink"],
        ["aria-label", "Permalink"],
      ];

      const marker = state.push("text", "", 0);
      marker.content = "↗";

      state.push("link_close", "a", -1);
    }

    state.push("div_close", "div", -1);
  }
}

function afterQuote(state: StateBlock) {
  state.push("blockquote_close", "blockquote", -1);
}

function beforeDetails(state: StateBlock, info: BBCodeTagInfo) {
  state.push("details_open", "details", 1);
  state.push("summary_open", "summary", 1);

  const summary = info.attrs?._default ?? "";
  if (summary) {
    const text = state.push("text", "", 0);
    text.content = summary;
  }

  state.push("summary_close", "summary", -1);
}

function afterDetails(state: StateBlock) {
  state.push("details_close", "details", -1);
}

function registerInlineRules(ruler: BBCodeRuler) {
  ruler.push("bold", { tag: "b", wrap: "span.bbcode-b" });
  ruler.push("italic", { tag: "i", wrap: "span.bbcode-i" });
  ruler.push("underline", { tag: "u", wrap: "span.bbcode-u" });
  ruler.push("strike", { tag: "s", wrap: "span.bbcode-s" });
  ruler.push("code", { tag: "code", replace: replaceInlineCode });
  ruler.push("url", { tag: "url", replace: replaceUrl });
  ruler.push("email", { tag: "email", replace: replaceEmail });
  ruler.push("image", { tag: "img", replace: replaceImage });
  ruler.push("spoiler", { tag: "spoiler", wrap: "span.spoiler" });
}

function registerBlockRules(ruler: BBCodeRuler) {
  ruler.push("code", { tag: "code", replace: replaceCodeBlock });
  ruler.push("quote", {
    tag: "quote",
    before: beforeQuote,
    after: afterQuote,
  });
  ruler.push("details", {
    tag: "details",
    before: beforeDetails,
    after: afterDetails,
  });
  ruler.push("spoiler", { tag: "spoiler", wrap: "div.spoiler" });
}

export function bbcodePlugin(md: MarkdownIt) {
  const engine = md as BBCodeMarkdown;
  engine.block.bbcode = new BBCodeRuler();
  engine.inline.bbcode = new BBCodeRuler();

  registerInlineRules(engine.inline.bbcode);
  registerBlockRules(engine.block.bbcode);

  engine.inline.ruler.push("bbcode-inline", (state, silent) =>
    tokenizeBBCode(state, silent, engine.inline.bbcode),
  );

  engine.inline.ruler2.before("fragments_join", "bbcode-inline", processBBCode);

  engine.block.ruler.after(
    "fence",
    "bbcode",
    (state, startLine, endLine, silent) =>
      applyBBCode(state, startLine, endLine, silent, md),
    { alt: ["paragraph", "reference", "blockquote", "list"] },
  );
}
