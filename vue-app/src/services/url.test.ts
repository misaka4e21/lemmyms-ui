import { describe, expect, it } from "vitest";

import { safeEmbedUrl, safeExternalUrl, safeReturnPath } from "./url";

describe("safeExternalUrl", () => {
  it("accepts http and https URLs unchanged", () => {
    expect(safeExternalUrl("https://example.test/post")).toBe(
      "https://example.test/post",
    );
    expect(safeExternalUrl("http://example.test")).toBe("http://example.test");
  });

  it("rejects dangerous and malformed values", () => {
    for (const value of [
      "javascript:alert(1)",
      "JaVaScRiPt:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox",
      "file:///etc/passwd",
      "blob:https://example.test/x",
      "//example.test",
      "not a url",
      "",
      undefined,
    ]) {
      expect(safeExternalUrl(value)).toBeUndefined();
    }
  });
});

describe("safeEmbedUrl", () => {
  it("only allows https URLs", () => {
    expect(safeEmbedUrl("https://example.test/embed")).toBe(
      "https://example.test/embed",
    );
    expect(safeEmbedUrl("http://example.test/embed")).toBeUndefined();
    expect(safeEmbedUrl("javascript:alert(1)")).toBeUndefined();
  });
});

describe("safeReturnPath", () => {
  it("accepts same-origin paths with search and hash", () => {
    expect(safeReturnPath("/posts/1?sort=top#comments")).toBe(
      "/posts/1?sort=top#comments",
    );
  });

  it("rejects off-origin and scheme values", () => {
    expect(safeReturnPath("//evil.test")).toBe("/");
    expect(safeReturnPath("https://evil.test")).toBe("/");
    expect(safeReturnPath("javascript:alert(1)")).toBe("/");
    expect(safeReturnPath(undefined)).toBe("/");
  });
});
