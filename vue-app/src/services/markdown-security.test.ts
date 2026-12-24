import { describe, expect, it } from "vitest";

import { renderMarkdown, renderMarkdownWithoutImages } from "./markdown";

describe("markdown sanitizer security", () => {
  it("strips scripts, event handlers, and dangerous link schemes", () => {
    const payloads = [
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      '<a href="javascript:alert(1)">x</a>',
      "[](javascript:alert(1))",
      "[url=javascript:alert(1)]x[/url]",
      "[img]javascript:alert(1)[/img]",
    ].join("\n");
    const output = renderMarkdown(payloads);
    // Rejected payloads may survive as escaped text, which is inert. Only
    // executable forms matter: script/iframe elements, inline event handler
    // attributes, or dangerous schemes inside an href/src attribute.
    expect(output).not.toMatch(/<(script|iframe)[\s>]/i);
    expect(output).not.toMatch(/\sonerror\s*=/i);
    expect(output).not.toMatch(/(href|src)\s*=\s*["']?\s*javascript:/i);
  });

  it("renders spoiler summaries as escaped text", () => {
    const output = renderMarkdown(
      "::: spoiler <img src=x onerror=alert(1)>\nhidden\n:::",
    );
    // The payload must appear only as escaped text, never as a real element.
    expect(output).not.toContain("<img");
    expect(output).toContain("&lt;img");
  });

  it("removes all media elements in the without-images policy", () => {
    const media = [
      "![x](https://attacker.test/pixel.png)",
      '<video poster="https://attacker.test/pixel.png"><source src="https://attacker.test/a.mp4" /></video>',
      '<audio src="https://attacker.test/a.mp3"></audio>',
    ].join("\n");
    const output = renderMarkdownWithoutImages(media);
    // Media tags must be gone so no automatic requests fire on page load.
    // Links may survive as plain <a> anchors, which never auto-fetch.
    expect(output).not.toMatch(/<(img|video|audio|source|picture)\b/i);
    expect(output).not.toMatch(/poster=/i);
  });
});
