import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _SpaceComponent as Space,
  _IconComponent as Icon,
  _TabComponent as Tab,
  _TabsComponent as Tabs,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import SiteTaglineManagement from "./SiteTaglineManagement.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { clearSession } from "../services/session";

const success = <T>(data: T) => ({ state: "success", data }) as never;
const tagline = {
  id: 1,
  content: "Old copy",
  published_at: "2026-01-01T00:00:00Z",
};

describe("site tagline management", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    clearSession();
  });

  async function mount() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div />" } }],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(SiteTaglineManagement);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-space", Space);
    app.component("var-icon", Icon);
    app.component("var-tab", Tab);
    app.component("var-tabs", Tabs);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it("validates, creates, edits, deletes, paginates, and refreshes after mutations", async () => {
    const list = vi
      .spyOn(lemmyApi, "listTaglines")
      .mockResolvedValueOnce(success({ items: [tagline], next_page: "next" }))
      .mockResolvedValueOnce(success({ items: [tagline], next_page: "next" }))
      .mockResolvedValueOnce(
        success({ items: [tagline], prev_page: "previous" }),
      )
      .mockResolvedValue(success({ items: [tagline] }));
    const create = vi
      .spyOn(lemmyApi, "createTagline")
      .mockResolvedValue(success({ tagline }));
    const edit = vi
      .spyOn(lemmyApi, "editTagline")
      .mockResolvedValue(success({ tagline }));
    const remove = vi
      .spyOn(lemmyApi, "deleteTagline")
      .mockResolvedValue(success({ success: true }));
    const { app, host, router } = await mount();
    const textareas = () =>
      host.querySelectorAll<HTMLTextAreaElement>("textarea");
    await vi.waitFor(() =>
      expect(
        Array.from(textareas()).some(textarea => textarea.value === "Old copy"),
      ).toBe(true),
    );
    expect(list).toHaveBeenCalledWith({ page_cursor: undefined, limit: 20 });

    const createButton = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        button.textContent?.includes("Create"),
      );
    createButton()?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Enter tagline content.",
      ),
    );
    expect(create).not.toHaveBeenCalled();
    const newEditor = textareas()[0];
    newEditor.value = "New tagline";
    newEditor.dispatchEvent(new Event("input", { bubbles: true }));
    createButton()?.click();
    await vi.waitFor(() =>
      expect(create).toHaveBeenCalledWith({ content: "New tagline" }),
    );
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(2));

    const nextButton = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    await vi.waitFor(() => expect(nextButton()?.disabled).toBe(false));
    nextButton()?.click();
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(3));
    expect(list).toHaveBeenLastCalledWith({ page_cursor: "next", limit: 20 });

    await vi.waitFor(() =>
      expect(
        host.querySelector<HTMLButtonElement>('button[aria-label="Previous"]')
          ?.disabled,
      ).toBe(false),
    );
    const editButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Save"),
    );
    const itemEditor = textareas()[1];
    itemEditor.value = "Updated copy";
    itemEditor.dispatchEvent(new Event("input", { bubbles: true }));
    itemEditor.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.waitFor(() => expect(editButton?.disabled).toBe(false));
    editButton?.click();
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith({ id: 1, content: "Updated copy" }),
    );
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(4));

    const deleteButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Delete"),
    );
    await vi.waitFor(() => expect(deleteButton?.disabled).toBe(false));
    deleteButton?.click();
    await vi.waitFor(() => expect(remove).toHaveBeenCalledWith({ id: 1 }));
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(5));

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps taglines when a page fails and retries inline", async () => {
    const list = vi
      .spyOn(lemmyApi, "listTaglines")
      .mockResolvedValueOnce(success({ items: [tagline], next_page: "next" }))
      .mockRejectedValueOnce(new Error("Tagline page failed"))
      .mockResolvedValueOnce(success({ items: [tagline] }));
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(
        Array.from(host.querySelectorAll("textarea")).some(
          textarea => textarea.value === "Old copy",
        ),
      ).toBe(true),
    );
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Tagline page failed",
      ),
    );
    expect(
      Array.from(host.querySelectorAll("textarea")).some(
        textarea => textarea.value === "Old copy",
      ),
    ).toBe(true);

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Retry")
      ?.click();
    await vi.waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({ page_cursor: "next", limit: 20 }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')).toBeNull(),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
