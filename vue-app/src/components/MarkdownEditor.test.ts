import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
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
  beforeAll(() =>
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    ),
  );
  beforeAll(() =>
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        media: "(prefers-color-scheme: dark)",
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    ),
  );
  afterAll(() => vi.unstubAllGlobals());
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

  it("formats selected text from the toolbar and keyboard", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("hello world");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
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
    const bold = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Bold"]',
    )!;
    expect(bold.title.toLowerCase()).toBe("bold");
    expect(bold.textContent?.trim()).toBe("");
    expect(bold.querySelector("use")?.getAttribute("href")).toBe(
      "/assets/symbols.svg#icon-bold",
    );
    textarea.setSelectionRange(0, 5);
    bold.click();
    await nextTick();
    expect(textarea.value).toBe("**hello** world");
    textarea.setSelectionRange(10, 15);
    textarea.dispatchEvent(
      new KeyboardEvent("keydown", { key: "i", ctrlKey: true, bubbles: true }),
    );
    await nextTick();
    expect(textarea.value).toBe("**hello** *world*");
    app.unmount();
  });

  it("selects placeholder text after inserting formatting", async () => {
    const Wrapper = defineComponent({
      setup() {
        const value = ref("");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    host.querySelector<HTMLButtonElement>('button[aria-label="Bold"]')?.click();
    await vi.waitFor(() => expect(textarea.value).toBe("**___**"));
    await vi.waitFor(() =>
      expect([textarea.selectionStart, textarea.selectionEnd]).toEqual([2, 5]),
    );
    app.unmount();
  });

  it("submits its containing form with Ctrl+Enter", async () => {
    const submitted = vi.fn();
    const app = createApp({
      render: () =>
        h(
          "form",
          {
            onSubmit: (event: Event) => {
              event.preventDefault();
              submitted();
            },
          },
          [
            h(MarkdownEditor, {
              modelValue: "hello",
              label: "Post body",
              "onUpdate:modelValue": () => undefined,
            }),
          ],
        ),
    });
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    host.querySelector("textarea")?.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        ctrlKey: true,
        bubbles: true,
      }),
    );
    expect(submitted).toHaveBeenCalledOnce();
    app.unmount();
  });

  it("uploads multiple selected files in order", async () => {
    vi.spyOn(lemmyApi, "uploadImage")
      .mockResolvedValueOnce({
        state: "success",
        data: { image_url: "https://img.test/one" },
      } as never)
      .mockResolvedValueOnce({
        state: "success",
        data: { image_url: "https://img.test/two" },
      } as never);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("");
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
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [
        new File(["1"], "one.png", { type: "image/png" }),
        new File(["2"], "two.png", { type: "image/png" }),
      ],
    });
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.waitFor(() =>
      expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe(
        "![one.png](https://img.test/one)![two.png](https://img.test/two)",
      ),
    );
    app.unmount();
  });

  it("restores drafts only from the matching composition context", async () => {
    localStorage.setItem(
      "lemmyms:markdown-draft:anonymous:post:create",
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
    host
      .querySelector<HTMLButtonElement>('button[aria-label="Emoji"]')
      ?.click();
    await vi.waitFor(() =>
      expect(
        document.body.querySelector(".emoji-options button"),
      ).not.toBeNull(),
    );
    document.body
      .querySelector<HTMLButtonElement>(".emoji-options button")
      ?.click();
    await nextTick();
    expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe(
      "ab😀cd",
    );
    app.unmount();
  });

  it("loads the full emoji picker when opened", async () => {
    const app = createApp(MarkdownEditor, {
      modelValue: "",
      label: "Post body",
      emojiEnabled: true,
      "onUpdate:modelValue": () => undefined,
    });
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    host
      .querySelector<HTMLButtonElement>('button[aria-label="Emoji"]')
      ?.click();
    await vi.waitFor(() =>
      expect(document.body.querySelector("em-emoji-picker")).not.toBeNull(),
    );
    app.unmount();
  });

  it("returns focus to the emoji button when the popup is closed", async () => {
    const app = createApp(MarkdownEditor, {
      modelValue: "",
      label: "Post body",
      emojiEnabled: true,
      "onUpdate:modelValue": () => undefined,
    });
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const trigger = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Emoji"]',
    )!;
    trigger.click();
    await vi.waitFor(() =>
      expect(document.body.querySelector('[role="dialog"]')).not.toBeNull(),
    );
    const close = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>(
        '[role="dialog"] button',
      ),
    ).find(button => button.textContent?.trim().toLowerCase() === "close");
    close?.click();
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    app.unmount();
  });

  it("looks up and inserts a person mention", async () => {
    const list = vi.spyOn(lemmyApi, "listPersons").mockResolvedValue({
      state: "success",
      data: {
        items: [
          { person: { name: "alice", ap_id: "https://remote.test/u/alice" } },
        ],
      },
    } as never);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    await vi.waitFor(() =>
      expect(textarea.hasAttribute("data-tribute")).toBe(true),
    );
    textarea.value = "@al";
    textarea.focus();
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    textarea.setSelectionRange(3, 3);
    textarea.dispatchEvent(
      new KeyboardEvent("keydown", { key: "l", keyCode: 76, bubbles: true }),
    );
    textarea.dispatchEvent(
      new KeyboardEvent("keyup", { key: "l", keyCode: 76, bubbles: true }),
    );
    await vi.waitFor(() =>
      expect(list).toHaveBeenCalledWith(
        expect.objectContaining({ search_term: "al" }),
      ),
    );
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("@alice@remote.test"),
    );
    const option = Array.from(
      document.querySelectorAll(".tribute-container li"),
    ).find(item => item.textContent?.includes("@alice@remote.test"));
    expect(option).toBeDefined();
    option?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await vi.waitFor(() =>
      expect(textarea.value).toContain("@alice@remote.test"),
    );
    app.unmount();
  });

  it("completes community mentions and emoji shortcodes", async () => {
    const communities = vi
      .spyOn(lemmyApi, "listCommunities")
      .mockResolvedValue({
        state: "success",
        data: {
          items: [
            {
              community: { name: "news", ap_id: "https://remote.test/c/news" },
            },
          ],
        },
      } as never);
    const Wrapper = defineComponent({
      setup() {
        const value = ref("");
        return () =>
          h(MarkdownEditor, {
            modelValue: value.value,
            label: "Post body",
            "onUpdate:modelValue": next => (value.value = String(next)),
          });
      },
    });
    const app = createApp(Wrapper);
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const textarea = host.querySelector<HTMLTextAreaElement>("textarea")!;
    await vi.waitFor(() =>
      expect(textarea.hasAttribute("data-tribute")).toBe(true),
    );
    async function type(value: string) {
      textarea.value = value;
      textarea.focus();
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      await nextTick();
      textarea.setSelectionRange(value.length, value.length);
      textarea.dispatchEvent(
        new KeyboardEvent("keydown", { key: "e", keyCode: 69, bubbles: true }),
      );
      textarea.dispatchEvent(
        new KeyboardEvent("keyup", { key: "e", keyCode: 69, bubbles: true }),
      );
    }
    await type("!ne");
    await vi.waitFor(() =>
      expect(communities).toHaveBeenCalledWith(
        expect.objectContaining({ search_term: "ne" }),
      ),
    );
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("!news@remote.test"),
    );
    const communityOption = Array.from(
      document.querySelectorAll(".tribute-container li"),
    ).find(item => item.textContent?.includes("!news@remote.test"));
    communityOption?.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true }),
    );
    await vi.waitFor(() =>
      expect(textarea.value).toContain("!news@remote.test"),
    );
    await type(":grin");
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("grinning"),
    );
    const emojiOption = Array.from(
      document.querySelectorAll(".tribute-container li"),
    ).find(item => item.textContent?.includes("grinning"));
    emojiOption?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await vi.waitFor(() => expect(textarea.value).toContain("😀"));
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
    host
      .querySelector<HTMLButtonElement>('button[aria-label="Emoji"]')
      ?.click();
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('button[title="party"]'),
      ).not.toBeNull(),
    );
    document.body
      .querySelector<HTMLButtonElement>('button[title="party"]')
      ?.click();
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
