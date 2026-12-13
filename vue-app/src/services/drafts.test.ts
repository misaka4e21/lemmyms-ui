import { afterEach, describe, expect, it } from "vitest";
import { clearMarkdownDrafts } from "./drafts";

describe("markdown drafts", () => {
  afterEach(() => window.localStorage.clear());

  it("removes draft keys without clearing unrelated preferences", () => {
    window.localStorage.setItem("lemmyms:markdown-draft:post:create", "draft");
    window.localStorage.setItem(
      "lemmyms:markdown-draft:comment:1:new",
      "reply",
    );
    window.localStorage.setItem("interfaceLanguage", "zh-TW");

    clearMarkdownDrafts();

    expect(window.localStorage.getItem("interfaceLanguage")).toBe("zh-TW");
    expect(
      window.localStorage.getItem("lemmyms:markdown-draft:post:create"),
    ).toBeNull();
    expect(
      window.localStorage.getItem("lemmyms:markdown-draft:comment:1:new"),
    ).toBeNull();
  });
});
