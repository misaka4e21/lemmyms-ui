import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _ListComponent as List,
  _LoadingComponent as Loading,
  _SpaceComponent as Space,
  _IconComponent as Icon,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import SiteMediaManagement from "./SiteMediaManagement.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { clearSession } from "../services/session";

const { dialog } = vi.hoisted(() => ({
  dialog: vi.fn().mockResolvedValue("confirm"),
}));
const { session } = vi.hoisted(() => ({
  session: { user: null as unknown },
}));
vi.mock("@varlet/ui", async importOriginal => {
  const actual = await importOriginal<typeof import("@varlet/ui")>();
  return {
    ...actual,
    Dialog: Object.assign(dialog, { install: vi.fn() }),
  };
});
vi.mock("../services/session", async importOriginal => {
  const actual = await importOriginal<typeof import("../services/session")>();
  return {
    ...actual,
    currentUser: {
      get value() {
        return session.user;
      },
    },
    clearSession: () => {
      session.user = null;
    },
  };
});

const success = <T>(data: T) => ({ state: "success", data }) as never;
const firstImage = {
  local_image: {
    pictrs_alias: "first.png",
    published_at: "2026-01-01T00:00:00Z",
  },
  person: { id: 1, name: "alice" },
} as never;
const secondImage = {
  local_image: {
    pictrs_alias: "second.png",
    published_at: "2026-01-02T00:00:00Z",
  },
  person: { id: 2, name: "bob" },
} as never;

describe("site media management", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    dialog.mockReset().mockResolvedValue("confirm");
    vi.restoreAllMocks();
    session.user = null;
  });

  async function mount() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/post/:id", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(SiteMediaManagement);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-list", List);
    app.component("var-loading", Loading);
    app.component("var-space", Space);
    app.component("var-icon", Icon);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it("confirms deletion, paginates, and refreshes the affected page", async () => {
    const listMedia = vi
      .spyOn(lemmyApi, "adminListMedia")
      .mockResolvedValueOnce(
        success({ items: [firstImage], next_page: "cursor-next" }),
      )
      .mockResolvedValueOnce(
        success({ items: [secondImage], prev_page: "cursor-previous" }),
      )
      .mockResolvedValueOnce(success({ items: [firstImage] }));
    const deleteMedia = vi
      .spyOn(lemmyApi, "deleteMedia")
      .mockResolvedValue(success({ success: true }));
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("first.png"));
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("second.png"));
    expect(listMedia).toHaveBeenLastCalledWith({
      page_cursor: "cursor-next",
      limit: 20,
    });

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Delete"))
      ?.click();
    await vi.waitFor(() =>
      expect(deleteMedia).toHaveBeenCalledWith({ filename: "second.png" }),
    );
    expect(dialog).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("second.png"),
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("first.png"));
    expect(host.querySelector(".media-list")?.textContent).not.toContain(
      "second.png",
    );
    expect(listMedia).toHaveBeenLastCalledWith({
      page_cursor: "cursor-previous",
      limit: 20,
    });

    app.unmount();
    router.options.history.destroy();
  });

  it("honors cancellation and reports a deletion failure", async () => {
    vi.spyOn(lemmyApi, "adminListMedia").mockResolvedValue(
      success({ items: [firstImage] }),
    );
    const deleteMedia = vi.spyOn(lemmyApi, "deleteMedia").mockResolvedValue({
      state: "failed",
      err: new Error("Media deletion denied"),
    } as never);
    const { app, host, router } = await mount();
    await vi.waitFor(() => expect(host.textContent).toContain("first.png"));
    const deleteButton = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        button.textContent?.includes("Delete"),
      );

    dialog.mockResolvedValueOnce("cancel");
    deleteButton()?.click();
    await vi.waitFor(() => expect(dialog).toHaveBeenCalledOnce());
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(host.textContent).toContain("first.png");

    deleteButton()?.click();
    await vi.waitFor(() => expect(deleteMedia).toHaveBeenCalledOnce());
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Media deletion denied",
      ),
    );
    expect(host.textContent).toContain("first.png");

    app.unmount();
    router.options.history.destroy();
  });

  it("locks controls while a page is pending and retries a failed page inline", async () => {
    const listMedia = vi
      .spyOn(lemmyApi, "adminListMedia")
      .mockResolvedValueOnce(
        success({ items: [firstImage], next_page: "cursor-next" }),
      )
      .mockRejectedValueOnce(new Error("Media page failed"))
      .mockResolvedValueOnce(
        success({ items: [secondImage], prev_page: "cursor-previous" }),
      );
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("first.png"));
    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() =>
      expect(listMedia).toHaveBeenLastCalledWith({
        page_cursor: "cursor-next",
        limit: 20,
      }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Media page failed",
      ),
    );
    expect(host.textContent).toContain("first.png");
    expect(next()?.disabled).toBe(false);

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("second.png"));
    expect(listMedia).toHaveBeenLastCalledWith({
      page_cursor: "cursor-next",
      limit: 20,
    });

    app.unmount();
    router.options.history.destroy();
  });

  it("appends the next page when infinite scrolling is enabled", async () => {
    session.user = {
      local_user_view: { local_user: { infinite_scroll_enabled: true } },
    };
    const listMedia = vi
      .spyOn(lemmyApi, "adminListMedia")
      .mockResolvedValueOnce(
        success({ items: [firstImage], next_page: "cursor-next" }),
      )
      .mockResolvedValueOnce(success({ items: [secondImage] }));
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("first.png"));
    const list = () =>
      host.querySelector<
        HTMLElement & {
          __vueParentComponent?: {
            emit: (event: string, ...args: unknown[]) => void;
          };
        }
      >(".var-list");
    await vi.waitFor(() => expect(list()).not.toBeNull());
    list()?.__vueParentComponent?.emit("load");
    await vi.waitFor(() =>
      expect(listMedia).toHaveBeenLastCalledWith({
        page_cursor: "cursor-next",
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("second.png"));
    expect(host.querySelector(".media-list")?.textContent).toContain(
      "first.png",
    );

    app.unmount();
    router.options.history.destroy();
  });
});
