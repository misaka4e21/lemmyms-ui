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
import {
  clearSession,
  loadCurrentUser,
  validateSession,
} from "../services/session";

vi.mock("../services/confirmation", () => ({
  confirmWithVarlet: vi.fn().mockResolvedValue(true),
}));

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
const bannedBob = { ...bob, banned: true } as LocalUserView;

type EmittingElement = HTMLElement & {
  __vueParentComponent?: {
    emit: (event: string, value: unknown) => void;
  };
};

function setSelect(host: HTMLElement, selector: string, value: string) {
  const element = host.querySelector<EmittingElement>(selector);
  expect(element).not.toBeNull();
  element?.__vueParentComponent?.emit("update:modelValue", value);
}

function typeSearch(host: HTMLElement, value: string) {
  const input = host.querySelector<HTMLInputElement>(
    'input[aria-label="Search users"]',
  );
  expect(input).not.toBeNull();
  if (!input) return undefined;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  return input;
}

function pressEnter(input: HTMLInputElement) {
  input.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
  );
}

function typeField(host: HTMLElement, label: string, value: string) {
  const input = host.querySelector<HTMLInputElement>(
    `input[aria-label="${label}"]`,
  );
  expect(input).not.toBeNull();
  if (!input) return undefined;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  return input;
}

describe("site user management", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    clearSession();
  });

  async function mount(path = "/") {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
        {
          path: "/admin/users/:person_id",
          name: "admin-user",
          component: { template: "<div />" },
        },
      ],
    });
    await router.push(path);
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

  it("searches the whole site, resets the cursor, and paginates the search", async () => {
    const listUsers = vi
      .spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(
        success({ items: [alice, bob], next_page: "cursor-next" }),
      )
      .mockResolvedValueOnce(
        success({ items: [alice], next_page: "search-next" }),
      )
      .mockResolvedValueOnce(
        success({ items: [alice], prev_page: "search-prev" }),
      );
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    expect(
      host.querySelector('a[href="/admin/users/11"]')?.textContent,
    ).toContain("alice");
    expect(listUsers).toHaveBeenCalledWith({
      search_term: undefined,
      banned_only: false,
      sort: "new",
      page_cursor: undefined,
      limit: 20,
    });

    typeSearch(host, "ali");
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2));
    expect(listUsers).toHaveBeenLastCalledWith({
      search_term: "ali",
      banned_only: false,
      sort: "new",
      page_cursor: undefined,
      limit: 20,
    });
    await vi.waitFor(() => expect(host.textContent).not.toContain("bob"));

    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(3));
    expect(listUsers).toHaveBeenLastCalledWith({
      search_term: "ali",
      banned_only: false,
      sort: "new",
      page_cursor: "search-next",
      limit: 20,
    });

    app.unmount();
    router.options.history.destroy();
  });

  it("filters and sorts through the backend", async () => {
    const listUsers = vi
      .spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(success({ items: [alice] }))
      .mockResolvedValueOnce(success({ items: [bannedBob] }))
      .mockResolvedValueOnce(success({ items: [alice] }));
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    setSelect(host, ".user-status-select", "banned");
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2));
    expect(listUsers).toHaveBeenLastCalledWith({
      search_term: undefined,
      banned_only: true,
      sort: "new",
      page_cursor: undefined,
      limit: 20,
    });
    await vi.waitFor(() => expect(host.textContent).toContain("bob"));

    setSelect(host, ".user-sort-select", "old");
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(3));
    expect(listUsers).toHaveBeenLastCalledWith({
      search_term: undefined,
      banned_only: true,
      sort: "old",
      page_cursor: undefined,
      limit: 20,
    });
    expect(host.textContent).toContain("Oldest");

    app.unmount();
    router.options.history.destroy();
  });

  it("filters by login and registration IP and resets paging", async () => {
    const listUsers = vi
      .spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(
        success({ items: [alice], next_page: "cursor-next" }),
      )
      .mockResolvedValueOnce(success({ items: [bob] }))
      .mockResolvedValueOnce(success({ items: [alice] }))
      .mockResolvedValueOnce(success({ items: [bob] }));
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2));
    expect(listUsers).toHaveBeenLastCalledWith(
      expect.objectContaining({ page_cursor: "cursor-next" }),
    );

    typeField(host, "Login IP or CIDR", "203.0.113.9");
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(3));
    expect(listUsers).toHaveBeenLastCalledWith({
      search_term: undefined,
      banned_only: false,
      ip: "203.0.113.9",
      sort: "new",
      page_cursor: undefined,
      limit: 20,
    });

    typeField(host, "Registration IP or CIDR", "198.51.100.0/24");
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(4));
    expect(listUsers).toHaveBeenLastCalledWith({
      search_term: undefined,
      banned_only: false,
      ip: "203.0.113.9",
      registration_ip: "198.51.100.0/24",
      sort: "new",
      page_cursor: undefined,
      limit: 20,
    });

    app.unmount();
    router.options.history.destroy();
  });

  it("uses a same-IP target from the route query and clears it", async () => {
    const listUsers = vi
      .spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValue(success({ items: [bob] }));
    const { app, host, router } = await mount(
      "/?same_ip_person_id=11&same_ip_name=alice",
    );

    await vi.waitFor(() => expect(host.textContent).toContain("bob"));
    expect(listUsers).toHaveBeenCalledWith(
      expect.objectContaining({ same_ip_person_id: 11 }),
    );
    expect(host.textContent).toContain(
      "Accounts sharing a login address with alice",
    );

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Clear"))
      ?.click();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.same_ip_person_id).toBeUndefined(),
    );
    await vi.waitFor(() =>
      expect(listUsers).toHaveBeenLastCalledWith(
        expect.not.objectContaining({ same_ip_person_id: 11 }),
      ),
    );
    expect(host.textContent).not.toContain(
      "Accounts sharing a login address with alice",
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the prior list when an IP filter fails", async () => {
    vi.spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(success({ items: [alice] }))
      .mockResolvedValueOnce({
        state: "failed",
        err: new Error("Invalid IP address"),
      } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    typeField(host, "Login IP or CIDR", "not-an-address");
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Invalid IP address",
      ),
    );
    expect(host.textContent).toContain("alice");

    app.unmount();
    router.options.history.destroy();
  });

  it("ignores an older response that resolves after a newer search", async () => {
    let resolveOld!: (value: unknown) => void;
    const oldResult = new Promise(resolve => {
      resolveOld = resolve;
    });
    const listUsers = vi
      .spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(success({ items: [alice] }))
      .mockImplementationOnce(() => oldResult as never)
      .mockResolvedValueOnce(success({ items: [alice] }));
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    const search = typeSearch(host, "a");
    if (search) pressEnter(search);
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(2));

    const nextSearch = typeSearch(host, "ali");
    if (nextSearch) pressEnter(nextSearch);
    await vi.waitFor(() => expect(listUsers).toHaveBeenCalledTimes(3));

    resolveOld(success({ items: [bob] }));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(host.textContent).toContain("alice");
    expect(host.textContent).not.toContain("bob");

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the last result and shows an error when a search fails", async () => {
    vi.spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(success({ items: [alice] }))
      .mockResolvedValueOnce({
        state: "failed",
        err: new Error("Search failed"),
      } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    const search = typeSearch(host, "missing");
    if (search) pressEnter(search);
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Search failed",
      ),
    );
    expect(host.textContent).toContain("alice");

    app.unmount();
    router.options.history.destroy();
  });

  it("hides email addresses by default and reveals them on request", async () => {
    vi.spyOn(lemmyApi, "adminListUsers").mockResolvedValue(
      success({ items: [alice] }),
    );
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    expect(host.textContent).not.toContain("alice@example.test");

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Show emails"))
      ?.click();
    await vi.waitFor(() =>
      expect(host.textContent).toContain("alice@example.test"),
    );

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Hide emails"))
      ?.click();
    await vi.waitFor(() =>
      expect(host.textContent).not.toContain("alice@example.test"),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps rows and locks pagination while the next page is pending", async () => {
    let resolveNext!: (value: unknown) => void;
    const pending = new Promise(resolve => {
      resolveNext = resolve;
    });
    vi.spyOn(lemmyApi, "adminListUsers")
      .mockResolvedValueOnce(
        success({ items: [alice], next_page: "cursor-next" }),
      )
      .mockImplementationOnce(() => pending as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    expect(next()?.disabled).toBe(true);

    resolveNext(success({ items: [bob] }));
    await vi.waitFor(() => expect(host.textContent).toContain("bob"));
    expect(next()).toBeNull();

    app.unmount();
    router.options.history.destroy();
  });

  it("updates administrator membership", async () => {
    vi.spyOn(lemmyApi, "adminListUsers").mockResolvedValue(
      success({ items: [bob] }),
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

    await vi.waitFor(() => expect(host.textContent).toContain("bob"));
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Make admin"))
      ?.click();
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

    await vi.waitFor(() => expect(host.textContent).toContain("alice"));
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Make admin"))
      ?.click();
    await vi.waitFor(() => expect(addAdmin).toHaveBeenCalledOnce());
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Forbidden",
      ),
    );
    expect(host.textContent).not.toContain("Saved");

    app.unmount();
    router.options.history.destroy();
  });

  it("lets the current administrator leave the administrator team", async () => {
    vi.spyOn(lemmyApi, "adminListUsers").mockResolvedValue(
      success({ items: [alice] }),
    );
    const addAdmin = vi
      .spyOn(lemmyApi, "addAdmin")
      .mockResolvedValue(success({ admins: [] }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 200 })),
    );
    await validateSession();
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({
        local_user_view: {
          person: { id: 99, name: "admin" },
          local_user: { admin: true },
        },
        moderates: [],
      }),
    );
    await loadCurrentUser();
    const { app, host, router } = await mount();

    const leave = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        button.textContent?.includes("Leave the admin team"),
      );
    await vi.waitFor(() => expect(leave()).toBeDefined());
    leave()?.click();
    await vi.waitFor(() =>
      expect(addAdmin).toHaveBeenCalledWith({ person_id: 99, added: false }),
    );
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe("/"));

    app.unmount();
    router.options.history.destroy();
  });
});
