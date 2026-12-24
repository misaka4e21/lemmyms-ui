import MarkdownIt from "markdown-it";
import container from "markdown-it-container";
import footnote from "markdown-it-footnote";
import { html5Media } from "markdown-it-html5-media";
import highlight from "markdown-it-highlightjs/core";
import bidi from "markdown-it-bidi";
import ruby from "markdown-it-ruby";
import sub from "markdown-it-sub";
import sup from "markdown-it-sup";
import cjkFriendly from "markdown-it-cjk-friendly";
import linkAttributes from "markdown-it-link-attributes";
import hljs from "highlight.js/lib/common";
import sanitizeHtml from "sanitize-html";
import type Token from "markdown-it/lib/token.mjs";
import { bbcodePlugin } from "./bbcode";

const markdownHtmlPolicy: sanitizeHtml.IOptions = {
  allowedTags: [
    "a",
    "abbr",
    "b",
    "blockquote",
    "br",
    "caption",
    "cite",
    "code",
    "del",
    "details",
    "div",
    "em",
    "figcaption",
    "figure",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "i",
    "img",
    "input",
    "kbd",
    "li",
    "mark",
    "ol",
    "p",
    "picture",
    "pre",
    "q",
    "ruby",
    "rt",
    "s",
    "samp",
    "section",
    "small",
    "source",
    "span",
    "strong",
    "sub",
    "summary",
    "sup",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
    "u",
    "ul",
    "var",
    "video",
    "audio",
  ],
  allowedAttributes: {
    "*": ["aria-hidden", "aria-label", "class", "title"],
    a: ["href", "name", "rel", "target"],
    audio: ["controls", "loop", "muted", "preload", "src"],
    details: ["open"],
    img: ["alt", "height", "loading", "src", "width"],
    input: [
      {
        name: "type",
        values: ["checkbox"],
      },
      "checked",
      "disabled",
    ],
    li: ["id", "value"],
    ol: ["start", "reversed"],
    source: ["src", "type"],
    sup: ["id"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
    video: [
      "controls",
      "height",
      "loop",
      "muted",
      "poster",
      "preload",
      "src",
      "width",
    ],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    a: (_tagName, attributes) => ({
      tagName: "a",
      attribs: {
        ...attributes,
        rel: Array.from(
          new Set([
            ...(attributes.rel?.split(/\s+/).filter(Boolean) ?? []),
            "noopener",
            "noreferrer",
            "nofollow",
          ]),
        ).join(" "),
      },
    }),
  },
};

const markdownHtmlWithoutImagesPolicy: sanitizeHtml.IOptions = {
  ...markdownHtmlPolicy,
  allowedTags: Array.isArray(markdownHtmlPolicy.allowedTags)
    ? markdownHtmlPolicy.allowedTags.filter(
        tag =>
          tag !== "img" &&
          tag !== "picture" &&
          tag !== "video" &&
          tag !== "audio" &&
          tag !== "source",
      )
    : [],
};

function sanitizeMarkdownHtml(
  html: string,
  policy: sanitizeHtml.IOptions = markdownHtmlPolicy,
) {
  return sanitizeHtml(html, policy);
}

export const instanceLinkRegex = new RegExp(
  "(/[cmu]/|!|@)[a-zA-Z\\d._%+-]+@[a-zA-Z\\d.-]+\\.[a-zA-Z]{2,}(?:/?\\?[a-zA-Zd_-]+=[a-zA-Zd+-_]+(?:&[a-zA-Zd_-]+=[a-zA-Zd+-_]+)*)?",
  "g",
);
const localActorNameChars = String.raw`\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー・\p{Script=Hangul}a-zA-Z0-9_`;
const localUserMentionRegex = new RegExp(
  `(?<![\\w@.+-])@([${localActorNameChars}]+)(?![${localActorNameChars}@-])`,
  "gu",
);

function instanceLinkParser(md: MarkdownIt) {
  md.core.ruler.push("lemmy-instance-links", state => {
    for (const parent of state.tokens) {
      if (parent.type !== "inline" || !parent.children) continue;
      const output: Token[] = [];
      for (const token of parent.children) {
        if (token.type !== "text" || !instanceLinkRegex.test(token.content)) {
          instanceLinkRegex.lastIndex = 0;
          output.push(token);
          continue;
        }
        instanceLinkRegex.lastIndex = 0;
        let last = 0;
        for (const match of token.content.matchAll(instanceLinkRegex)) {
          const start = match.index ?? 0;
          if (start > last) {
            const text = new state.Token("text", "", 0);
            text.content = token.content.slice(last, start);
            output.push(text);
          }
          const value = match[0];
          const href = value.startsWith("!")
            ? `/c/${value.slice(1)}`
            : value.startsWith("@")
              ? `/u/${value.slice(1)}`
              : value.startsWith("/m/")
                ? `/c/${value.slice(3)}`
                : value;
          const open = new state.Token("link_open", "a", 1);
          open.attrs = [
            ["href", href],
            [
              "class",
              value.startsWith("@") || value.startsWith("/u/")
                ? "user-link"
                : "community-link",
            ],
          ];
          const text = new state.Token("text", "", 0);
          text.content = value;
          output.push(open, text, new state.Token("link_close", "a", -1));
          last = start + value.length;
        }
        if (last < token.content.length) {
          const text = new state.Token("text", "", 0);
          text.content = token.content.slice(last);
          output.push(text);
        }
      }
      parent.children = output;
    }
  });
}

function localUserMentionParser(md: MarkdownIt) {
  md.core.ruler.push("lemmy-local-user-mentions", state => {
    for (const parent of state.tokens) {
      if (parent.type !== "inline" || !parent.children) continue;

      const output: Token[] = [];
      let linkDepth = 0;
      for (const token of parent.children) {
        if (token.type === "link_open") linkDepth++;
        if (token.type === "link_close") linkDepth--;

        if (token.type !== "text" || linkDepth > 0) {
          output.push(token);
          continue;
        }

        const matches = Array.from(
          token.content.matchAll(localUserMentionRegex),
        );
        if (matches.length === 0) {
          output.push(token);
          continue;
        }

        let last = 0;
        for (const match of matches) {
          const start = match.index ?? 0;
          if (start > last) {
            const text = new state.Token("text", "", 0);
            text.content = token.content.slice(last, start);
            output.push(text);
          }

          const username = match[1];
          const open = new state.Token("link_open", "a", 1);
          open.attrs = [
            ["href", `/u/${encodeURIComponent(username)}`],
            ["class", "user-link"],
          ];
          const mention = new state.Token("text", "", 0);
          mention.content = match[0];
          output.push(open, mention, new state.Token("link_close", "a", -1));
          last = start + match[0].length;
        }

        if (last < token.content.length) {
          const text = new state.Token("text", "", 0);
          text.content = token.content.slice(last);
          output.push(text);
        }
      }

      parent.children = output;
    }
  });
}

export function pictrsThumbnail(source: string) {
  try {
    const absolute = /^[a-z][a-z\d+.-]*:/i.test(source);
    const protocolRelative = source.startsWith("//");
    const url = new URL(
      source,
      typeof window === "undefined"
        ? "https://localhost/"
        : window.location.href,
    );
    if (/\/(?:api\/v[34]\/image|pictrs\/image)/.test(url.pathname)) {
      url.searchParams.set("max_size", "256");
      if (absolute) return url.href;
      if (protocolRelative)
        return `//${url.host}${url.pathname}${url.search}${url.hash}`;
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // Relative and malformed image URLs are rendered as authored.
  }
  return source;
}

function createMarkdown() {
  const md = new MarkdownIt("default", {
    html: true,
    linkify: true,
    typographer: true,
    breaks: true,
  })
    .use(sub)
    .use(sup)
    .use(footnote)
    .use(html5Media)
    .use(ruby)
    .use(bidi)
    .use(cjkFriendly)
    .use(linkAttributes, { attrs: { rel: "noopener nofollow" } })
    .use(highlight, {
      inline: true,
      hljs,
      auto: true,
      code: true,
      ignoreIllegals: true,
    })
    .use(bbcodePlugin);

  md.use(
    container as unknown as (md: MarkdownIt, ...params: any[]) => void,
    "spoiler",
    {
      validate: (params: string) => params.trim().match(/^spoiler\s+(.*)$/),
      render: (tokens: Token[], index: number) =>
        tokens[index].nesting === 1
          ? `<details><summary>${markdownInlineLimited.renderInline(tokens[index].info.trim().replace(/^spoiler\s+/, ""))}</summary>\n`
          : "</details>\n",
    },
  );
  instanceLinkParser(md);
  localUserMentionParser(md);
  md.renderer.rules.table_open = () => '<table class="table">';
  md.core.ruler.after("inline", "gfm-task-list", state => {
    const tokens = state.tokens;
    for (let index = 0; index < tokens.length; index++) {
      const item = tokens[index];
      if (item.type !== "inline" || !item.children?.length) continue;
      const first = item.children[0];
      const match = first.content.match(/^\[([ xX])\]\s+/);
      if (first.type !== "text" || !match) continue;

      first.content = first.content.slice(match[0].length);
      const marker = new state.Token("html_inline", "", 0);
      marker.content = `<span class="task-list-checkbox" aria-hidden="true">${match[1].trim() ? "☑" : "☐"}</span> `;
      item.children.unshift(marker);
      for (let parent = index - 1; parent >= 0; parent--) {
        if (tokens[parent].type === "list_item_open") {
          tokens[parent].attrJoin("class", "task-list-item");
          break;
        }
        if (tokens[parent].type === "list_item_close") break;
      }
    }
  });
  const defaultImage = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const title = token.attrGet("title") ?? "";
    if (title.startsWith("emoji ")) token.attrJoin("class", "icon icon-emoji");
    return defaultImage?.(tokens, index, options, env, renderer) ?? "";
  };
  md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
    tokens[index].attrJoin("rel", "noopener noreferrer nofollow");
    return renderer.renderToken(tokens, index, options);
  };
  return md;
}

// Deliberately not exported: every render must go through the sanitize-html
// policies above. Exporting raw instances invites XSS bypasses.
const markdown = createMarkdown();
const markdownWithoutImages = createMarkdown().disable("image");
const markdownInlineLimited = new MarkdownIt("zero").enable([
  "emphasis",
  "backticks",
  "strikethrough",
]);

export function renderMarkdown(source: string) {
  return sanitizeMarkdownHtml(markdown.render(source));
}

export function renderMarkdownWithoutImages(source: string) {
  return sanitizeMarkdownHtml(
    markdownWithoutImages.render(source),
    markdownHtmlWithoutImagesPolicy,
  );
}

export function renderMarkdownInline(source: string) {
  return markdownInlineLimited.renderInline(source);
}

export function stripSpoilers(source: string, replacement: string) {
  return source.replace(/::: spoiler [^]*?:::/g, replacement);
}
