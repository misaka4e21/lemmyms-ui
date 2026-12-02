import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
  _SpaceComponent as Space,
  _IconComponent as Icon,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";
import type { LocalUserView } from "lemmy-js-client";

import SiteUserManagement from "./SiteUserManagement.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { clearSession } from "../services/session";

const success = <T>(data: T) => ({ state: "success", data }) as never;
const alice = {
  person: {
    id: 11,
    name: "alice",
    display_name: "Alice",
    published_at: "2026-01-01T00:00:00Z",
    post_count: 3,
    comment_count: 5,
    local: true,
  },
  local_user: { id: 11, email: "alice@example.test", admin: false },
  banned: false,
} as unknown as LocalUserView;
const bob = {
  person: {
    id: 12,
    name: "bob",
    published_at: "2026-01-02T00:00:00Z",
    post_count: 0,
    comment_count: 0,
    local: true,
  },
  local_user: { id: 12, email: "bob@example.test", admin: false },
  banned: false,
} as unknown as LocalUserView;

describe("site user management", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    clearSession();
  });

  async function mount() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(SiteUserManagement, { initialAdmins: [] });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.component("var-space", Space);
    app.component("var-icon", Icon);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it("searches the page, paginates, and updates administrator membership", async () => {
    const listUsers = vi
      .spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(
        success({ items: [alice, bob], next_page: "cursor-next" }),
      )
      .mockResolvedValueOnce(
        success({ items: [bob], prev_page: "cursor-prev" }),
      );
    const addAdmin = vi.spyOn(lemmyApi, "addAdmin").mockResolvedValue(
      success({
        admins: [
          {
            person: bob.person,
            is_admin: true,
            banned: false,
          },
        ],
      }),
    );
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("alice@example.test"),
    );
    expect(listUsers).toHaveBeenCalledWith({
      banned_only: false,
      page_cursor: undefined,
      limit: 20,
    });
    const search = host.querySelector<HTMLInputElement>(
      'input[aria-label="Search users"]',
    );
    expect(search).not.toBeNull();
    if (search) {
      search.value = "alice";
      search.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await vi.waitFor(() =>
      expect(host.textContent).not.toContain("bob@example.test"),
    );
    expect(host.textContent).toContain("alice@example.test");
    if (search) {
      search.value = "";
      search.dispatchEvent(new Event("input", { bubbles: true }));
    }

    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() => {
      expect(listUsers).toHaveBeenCalledTimes(2);
      expect(host.textContent).toContain("bob@example.test");
    });
    expect(listUsers).toHaveBeenLastCalledWith({
      banned_only: false,
      page_cursor: "cursor-next",
      limit: 20,
    });

    const adminButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Make admin"),
    );
    adminButton?.click();
    await vi.waitFor(() =>
      expect(addAdmin).toHaveBeenCalledWith({ person_id: 12, added: true }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Saved"));
    expect(host.querySelector(".admin-list")?.textContent).toContain("bob");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows backend denials without claiming an administrator change", async () => {
    vi.spyOn(lemmyApi, "adminListUsers").mockResolvedValue(
      success({ items: [alice] }),
    );
    const addAdmin = vi.spyOn(lemmyApi, "addAdmin").mockResolvedValue({
      state: "failed",
      err: new Error("Forbidden"),
    } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("alice@example.test"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Make admin"))
      ?.click();
    await vi.waitFor(() => expect(addAdmin).toHaveBeenCalledOnce());
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Forbidden",
      ),
    );
    expect(host.textContent).not.toContain("Administrator membership updated.");

    app.unmount();
    router.options.history.destroy();
  });
});
