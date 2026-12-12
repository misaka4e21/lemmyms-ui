import { describe, expect, it } from "vitest";
import MarkdownIt from "markdown-it";

import { bbcodePlugin, parseBBCodeTag } from "./bbcode";

function render(source: string) {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: true,
  });
  md.use(bbcodePlugin);
  return md.render(source);
}

describe("BBCode parser", () => {
  it("parses opening, closing, and attribute forms", () => {
    expect(parseBBCodeTag("[b]", 0, 3)).toMatchObject({
      tag: "b",
      length: 3,
    });
    expect(parseBBCodeTag("[/b]", 0, 4)).toMatchObject({
      tag: "b",
      closing: true,
      length: 4,
    });
    expect(parseBBCodeTag("[url=https://example.org]", 0, 27)).toMatchObject({
      tag: "url",
      length: 25,
      attrs: { _default: "https://example.org" },
    });
    expect(
      parseBBCodeTag("[url='https://example.org/a?b=1']", 0, 35),
    ).toMatchObject({
      tag: "url",
      attrs: { _default: "https://example.org/a?b=1" },
    });
    expect(parseBBCodeTag('[quote="alice, post:1"]', 0, 23)).toMatchObject({
      tag: "quote",
      attrs: { _default: "alice, post:1" },
    });
    expect(parseBBCodeTag("[details=Summary]", 0, 17)).toMatchObject({
      tag: "details",
      attrs: { _default: "Summary" },
    });
  });

  it("normalizes tags to lower case", () => {
    expect(parseBBCodeTag("[EMAIL]", 0, 7)).toMatchObject({ tag: "email" });
    expect(parseBBCodeTag("[/EMAIL]", 0, 8)).toMatchObject({
      tag: "email",
      closing: true,
    });
  });

  it("requires only whitespace after a multiline close tag", () => {
    expect(parseBBCodeTag("[/quote]   ", 0, 11, true)).toMatchObject({
      tag: "quote",
      closing: true,
    });
    expect(parseBBCodeTag("[/quote] x", 0, 10, true)).toBeNull();
  });

  it("leaves unknown and malformed tags alone", () => {
    expect(parseBBCodeTag("[unknown]", 0, 9)).toMatchObject({
      tag: "unknown",
    });
    expect(parseBBCodeTag("[b", 0, 2)).toBeNull();
    expect(parseBBCodeTag("plain text", 0, 10)).toBeNull();
  });
});

describe("BBCode markdown-it rules", () => {
  it("renders an inline wrap tag", () => {
    expect(render("[b]text[/b]")).toContain(
      '<span class="bbcode-b">text</span>',
    );
  });

  it("keeps an unmatched tag as text", () => {
    const rendered = render("[b]text");
    expect(rendered).toContain("[b]text");
    expect(rendered).not.toContain("bbcode-b");
  });

  it("pairs nested wrap tags", () => {
    expect(render("[b]bold [i]italic[/i][/b]")).toContain(
      '<span class="bbcode-b">bold <span class="bbcode-i">italic</span></span>',
    );
  });

  it("does not parse BBCode inside a fenced code block", () => {
    const fence = String.fromCharCode(96).repeat(3);
    const rendered = render(fence + "\n[quote]hello[/quote]\n" + fence);
    expect(rendered).toContain("[quote]hello[/quote]");
    expect(rendered).not.toContain("bbcode-quote");
  });
});
