import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import {
  _ButtonComponent as Button,
  _InputComponent as Input,
  _TabsComponent as Tabs,
  _TabComponent as Tab,
} from "@varlet/ui";

import MarkdownEditor from "./MarkdownEditor.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

describe("Markdown editor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    localStorage.removeItem("lemmyms:markdown-draft:post:create");
  });

  it("switches between editing and a rendered Markdown preview", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(MarkdownEditor, {
      modelValue: "**Formatted**",
      label: "Post body",
      "onUpdate:modelValue": () => undefined,
    });
    app.component("var-input", Input);
    app.component("var-button", Button);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    expect(host.querySelector("textarea")).not.toBeNull();
    Array.from(host.querySelectorAll<HTMLElement>(".var-tab"))
      .find(tab => tab.textContent?.includes("Preview"))
      ?.click();
    await nextTick();
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.querySelector(".markdown-preview strong")?.textContent).toBe(
      "Formatted",
    );
    app.unmount();
  });

  it("restores drafts only from the matching composition context", async () => {
    localStorage.setItem(
      "lemmyms:markdown-draft:post:create",
      "Recovered draft",
    );
    const mountEditor = async (contextKey: string) => {
      const host = document.createElement("div");
      document.body.append(host);
      const Wrapper = defineComponent({
        setup() {
          const value = ref("");
          return () =>
            h(MarkdownEditor, {
              modelValue: value.value,
              label: "Post body",
              contextKey,
              "onUpdate:modelValue": next => (value.value = String(next)),
            });
        },
      });
      const app = createApp(Wrapper);
      app.component("var-input", Input);
      app.component("var-button", Button);
      app.component("var-tabs", Tabs);
      app.component("var-tab", Tab);
      app.provide("i18n", await createLocalization("en"));
      app.mount(host);
      await nextTick();
      return { app, host };
    };
    const matching = await mountEditor("post:create");
    expect(
      matching.host.querySelector<HTMLTextAreaElement>("textarea")?.value,
    ).toBe("Recovered draft");
    matching.app.unmount();
    const isolated = await mountEditor("comment:13:new");
    expect(
      isolated.host.querySelector<HTMLTextAreaElement>("textarea")?.value,
    ).toBe("");
    isolated.app.unmount();
  });

  it("inserts standard emoji at the current cursor", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("abcd");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            emojiEnabled: true,
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.component("var-input", Input);
    app.component("var-button", Button);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    textarea.setSelectionRange(2, 2);
    host.querySelector<HTMLButtonElement>(".emoji-options button")?.click();
    await nextTick();
    expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe(
      "ab😀cd",
    );
    app.unmount();
  });

  it("inserts site emoji as a Markdown media reference", async () => {
    vi.spyOn(lemmyApi, "listCustomEmojis").mockResolvedValue({
      state: "success",
      data: {
        custom_emojis: [
          {
            custom_emoji: {
              id: 8,
              shortcode: "party",
              image_url: "https://img.test/party.png",
              alt_text: "party",
              category: "fun",
              published_at: "2026-01-01T00:00:00.000Z",
            },
            keywords: [],
          },
        ],
      },
    } as never);
    const host = document.createElement("div");
    document.body.append(host);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            emojiEnabled: true,
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.component("var-input", Input);
    app.component("var-button", Button);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    await vi.waitFor(() =>
      expect(host.querySelector('button[title="party"]')).not.toBeNull(),
    );
    host.querySelector<HTMLButtonElement>('button[title="party"]')?.click();
    await nextTick();
    expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe(
      '![party](https://img.test/party.png "emoji party")',
    );
    app.unmount();
  });

  it("pastes media at the cursor while keeping text when storage is unavailable", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage is unavailable.");
    });
    vi.spyOn(lemmyApi, "uploadImage").mockResolvedValue({
      state: "success",
      data: { image_url: "https://img.test/paste.png" },
    } as never);
    const host = document.createElement("div");
    document.body.append(host);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("before after");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            uploadsEnabled: true,
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.component("var-input", Input);
    app.component("var-button", Button);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    textarea.setSelectionRange(7, 7);
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    const file = new File(["image"], "paste.png", { type: "image/png" });
    Object.defineProperty(paste, "clipboardData", { value: { files: [file] } });
    textarea.dispatchEvent(paste);
    await vi.waitFor(() =>
      expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe(
        "before ![paste.png](https://img.test/paste.png)after",
      ),
    );
    expect(lemmyApi.uploadImage).toHaveBeenCalledWith({ image: file });
    app.unmount();
  });

  it("reports upload failures without changing text and respects disabled uploads", async () => {
    const upload = vi.spyOn(lemmyApi, "uploadImage").mockResolvedValue({
      state: "failed",
      err: new Error("Upload rejected."),
    } as never);
    const host = document.createElement("div");
    document.body.append(host);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("keep this text");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            uploadsEnabled: true,
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.component("var-input", Input);
    app.component("var-button", Button);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    textarea.setSelectionRange(5, 5);
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", {
      value: {
        files: [new File(["image"], "failed.png", { type: "image/png" })],
      },
    });
    textarea.dispatchEvent(paste);
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Upload rejected.",
      ),
    );
    expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe(
      "keep this text",
    );
    app.unmount();

    const disabledHost = document.createElement("div");
    document.body.append(disabledHost);
    const disabledApp = createApp(MarkdownEditor, {
      modelValue: "unchanged",
      label: "Post body",
      uploadsEnabled: true,
      uploadDisabled: true,
      "onUpdate:modelValue": () => undefined,
    });
    disabledApp.component("var-input", Input);
    disabledApp.component("var-button", Button);
    disabledApp.component("var-tabs", Tabs);
    disabledApp.component("var-tab", Tab);
    disabledApp.provide("i18n", await createLocalization("en"));
    disabledApp.mount(disabledHost);
    expect(
      disabledHost.querySelector<HTMLInputElement>('input[type="file"]')
        ?.disabled,
    ).toBe(true);
    expect(upload).toHaveBeenCalledTimes(1);
    disabledApp.unmount();
  });
});
