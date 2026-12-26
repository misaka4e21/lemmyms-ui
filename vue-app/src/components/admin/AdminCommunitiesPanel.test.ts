import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _IconComponent as Icon,
  _InputComponent as Input,
  _ListComponent as List,
  _LoadingComponent as Loading,
  _SegmentedButtonsComponent as SegmentedButtons,
  _SpaceComponent as Space,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../../services/adminCommunities", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/adminCommunities")>();
  return {
    ...actual,
    listAdminCommunities: vi.fn(),
    setCommunityBan: vi.fn(),
  };
});

const { session } = vi.hoisted(() => ({
  session: { user: null as unknown },
}));
vi.mock("../../services/session", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/session")>();
  return {
    ...actual,
    currentUser: {
      get value() {
        return session.user;
      },
    },
  };
});

import AdminCommunitiesPanel from "./AdminCommunitiesPanel.vue";
import { createLocalization } from "../../services/localization";
import {
  listAdminCommunities,
  setCommunityBan,
  type AdminCommunityView,
} from "../../services/adminCommunities";

const localCommunity = {
  community: {
    id: 8,
    name: "local",
    title: "Local Community",
    deleted: true,
    removed: true,
    access_policy: "private",
    require_login: true,
    directory_visible: false,
  },
  banned: false,
} as unknown as AdminCommunityView;

const bannedCommunity = {
  community: {
    id: 9,
    name: "remote",
    title: "Remote Community",
    deleted: false,
    removed: false,
    access_policy: "public",
    require_login: false,
    directory_visible: true,
  },
  banned: true,
} as unknown as AdminCommunityView;

async function setInput(input: HTMLInputElement | undefined, value: string) {
  if (!input) return;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await nextTick();
}

async function mount(path = "/admin") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/admin", component: { template: "<div />" } },
      { path: "/c/:name", component: { template: "<div />" } },
      { path: "/c/:name/settings", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  await router.isReady();
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(AdminCommunitiesPanel);
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-icon", Icon);
  app.component("var-input", Input);
  app.component("var-list", List);
  app.component("var-loading", Loading);
  app.component("var-segmented-buttons", SegmentedButtons);
  app.component("var-space", Space);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  app.mount(host);
  return { app, host, router };
}

function selectScope(host: HTMLElement, value: string) {
  host
    .querySelector<
      HTMLElement & {
        __vueParentComponent?: {
          emit: (event: string, value: unknown) => void;
        };
      }
    >(".community-controls .var-segmented-buttons")
    ?.__vueParentComponent?.emit("update:modelValue", value);
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => {
    resolve = res;
  });
  return { promise, resolve };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  session.user = null;
  vi.mocked(listAdminCommunities).mockReset();
  vi.mocked(setCommunityBan).mockReset();
});

describe("admin communities panel", () => {
  it("renders local communities with state labels and management links", async () => {
    vi.mocked(listAdminCommunities).mockResolvedValue({
      items: [localCommunity],
    });
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Local Community"),
    );
    expect(listAdminCommunities).toHaveBeenCalledWith({
      view: "local",
      search_term: undefined,
      page_cursor: undefined,
      limit: 20,
    });
    expect(host.textContent).toContain("Deleted");
    expect(host.textContent).toContain("Removed");
    expect(host.textContent).toContain("Private");
    expect(host.textContent).toContain("Hidden from directory");
    expect(host.textContent).toContain("Login required");
    expect(host.querySelector('a[href="/c/local"]')).not.toBeNull();
    expect(host.querySelector('a[href="/c/local/settings"]')).not.toBeNull();

    app.unmount();
    router.options.history.destroy();
  });

  it("switches scopes, resets pagination, and hides community links for banned entries", async () => {
    vi.mocked(listAdminCommunities).mockImplementation(async (request = {}) => {
      if (request.view === "banned") return { items: [bannedCommunity] };
      if (request.page_cursor === "next-page")
        return { items: [localCommunity], next_page: "later" };
      return { items: [localCommunity], next_page: "next-page" };
    });
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Local Community"),
    );
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(listAdminCommunities).toHaveBeenLastCalledWith({
        view: "local",
        search_term: undefined,
        page_cursor: "next-page",
        limit: 20,
      }),
    );

    selectScope(host, "banned");
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remote Community"),
    );
    expect(listAdminCommunities).toHaveBeenLastCalledWith({
      view: "banned",
      search_term: undefined,
      page_cursor: undefined,
      limit: 20,
    });
    expect(router.currentRoute.value.query.tab).toBe("communities");
    expect(router.currentRoute.value.query.view).toBe("banned");
    expect(host.textContent).toContain("Banned");
    expect(host.querySelector('a[href="/c/remote"]')).toBeNull();

    app.unmount();
    router.options.history.destroy();
  });

  it("submits trimmed searches and ignores stale responses", async () => {
    vi.mocked(listAdminCommunities).mockResolvedValueOnce({
      items: [localCommunity],
    });
    const first = deferred<{ items: AdminCommunityView[] }>();
    const second = deferred<{ items: AdminCommunityView[] }>();
    vi.mocked(listAdminCommunities)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Local Community"),
    );
    const input = host.querySelector<HTMLInputElement>(
      ".community-search input",
    )!;
    await setInput(input, "  first  ");
    host
      .querySelector(".community-search")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(listAdminCommunities).toHaveBeenLastCalledWith({
        view: "local",
        search_term: "first",
        page_cursor: undefined,
        limit: 20,
      }),
    );

    await setInput(input, "  second  ");
    host
      .querySelector(".community-search")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(listAdminCommunities).toHaveBeenLastCalledWith({
        view: "local",
        search_term: "second",
        page_cursor: undefined,
        limit: 20,
      }),
    );

    second.resolve({
      items: [
        {
          ...localCommunity,
          community: {
            ...localCommunity.community,
            id: 11,
            name: "second",
            title: "Second Result",
          },
        },
      ],
    });
    await vi.waitFor(() => expect(host.textContent).toContain("Second Result"));
    first.resolve({
      items: [
        {
          ...localCommunity,
          community: {
            ...localCommunity.community,
            id: 12,
            name: "first",
            title: "First Result",
          },
        },
      ],
    });
    await nextTick();
    expect(host.textContent).toContain("Second Result");
    expect(host.textContent).not.toContain("First Result");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows loading, empty, and load failure states", async () => {
    const pending = deferred<{ items: AdminCommunityView[] }>();
    vi.mocked(listAdminCommunities).mockReturnValueOnce(pending.promise);
    const firstMount = await mount();
    expect(firstMount.host.textContent).toContain("Loading communities");
    pending.resolve({ items: [] });
    await vi.waitFor(() =>
      expect(firstMount.host.textContent).toContain(
        "No communities owned by this site.",
      ),
    );
    firstMount.app.unmount();
    firstMount.router.options.history.destroy();

    vi.mocked(listAdminCommunities).mockRejectedValue(
      new Error("Unable to list communities"),
    );
    const secondMount = await mount();
    await vi.waitFor(() =>
      expect(
        secondMount.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("Unable to list communities"),
    );
    expect(secondMount.host.textContent).not.toContain("Local Community");
    secondMount.app.unmount();
    secondMount.router.options.history.destroy();
  });

  it("unbans a community with a required reason and removes it from the list", async () => {
    vi.mocked(listAdminCommunities).mockResolvedValue({
      items: [bannedCommunity],
    });
    vi.mocked(setCommunityBan).mockResolvedValue({
      ...bannedCommunity,
      banned: false,
    });
    const { app, host, router } = await mount(
      "/admin?tab=communities&view=banned",
    );

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remote Community"),
    );
    expect(listAdminCommunities).toHaveBeenCalledWith({
      view: "banned",
      search_term: undefined,
      page_cursor: undefined,
      limit: 20,
    });
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Unban")
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector(".unban-form")).not.toBeNull(),
    );
    host
      .querySelector(".unban-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await nextTick();
    expect(setCommunityBan).not.toHaveBeenCalled();

    await setInput(
      host.querySelector<HTMLInputElement>(".unban-form input") ?? undefined,
      "  resolved  ",
    );
    host
      .querySelector(".unban-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(setCommunityBan).toHaveBeenCalledWith({
        community_id: 9,
        banned: false,
        reason: "resolved",
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Community unbanned on this site."),
    );
    expect(host.textContent).not.toContain("Remote Community");

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps a banned entry and shows the backend error when unban fails", async () => {
    vi.mocked(listAdminCommunities).mockResolvedValue({
      items: [bannedCommunity],
    });
    vi.mocked(setCommunityBan).mockRejectedValue(new Error("Unban denied"));
    const { app, host, router } = await mount(
      "/admin?tab=communities&view=banned",
    );

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remote Community"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Unban")
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector(".unban-form")).not.toBeNull(),
    );
    await setInput(
      host.querySelector<HTMLInputElement>(".unban-form input") ?? undefined,
      "resolved",
    );
    host
      .querySelector(".unban-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Unban denied",
      ),
    );
    expect(host.textContent).toContain("Remote Community");
    expect(host.textContent).toContain("Banned");

    app.unmount();
    router.options.history.destroy();
  });

  it("locks pagination while a page is pending and retries a failed page inline", async () => {
    const laterCommunity = {
      ...localCommunity,
      community: {
        ...localCommunity.community,
        id: 21,
        name: "later",
        title: "Later Community",
      },
    };
    vi.mocked(listAdminCommunities)
      .mockResolvedValueOnce({
        items: [localCommunity],
        next_page: "next-page",
      })
      .mockRejectedValueOnce(new Error("Community page failed"))
      .mockResolvedValueOnce({ items: [laterCommunity] });
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Local Community"),
    );
    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() =>
      expect(listAdminCommunities).toHaveBeenLastCalledWith({
        view: "local",
        search_term: undefined,
        page_cursor: "next-page",
        limit: 20,
      }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Community page failed",
      ),
    );
    expect(host.textContent).toContain("Local Community");
    expect(next()?.disabled).toBe(false);

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Later Community"),
    );
    expect(host.textContent).not.toContain("Local Community");

    app.unmount();
    router.options.history.destroy();
  });

  it("appends the next page when infinite scrolling is enabled", async () => {
    session.user = {
      local_user_view: { local_user: { infinite_scroll_enabled: true } },
    };
    vi.mocked(listAdminCommunities)
      .mockResolvedValueOnce({
        items: [localCommunity],
        next_page: "next-page",
      })
      .mockResolvedValueOnce({ items: [bannedCommunity] });
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Local Community"),
    );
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
      expect(listAdminCommunities).toHaveBeenLastCalledWith({
        view: "local",
        search_term: undefined,
        page_cursor: "next-page",
        limit: 20,
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remote Community"),
    );
    expect(host.textContent).toContain("Local Community");

    app.unmount();
    router.options.history.destroy();
  });
});
