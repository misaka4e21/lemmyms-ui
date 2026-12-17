import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import Community from "./Community.vue";
import { createLocalization } from "../services/localization";
import { currentRouteState } from "../router";

const { session } = vi.hoisted(() => ({ session: { user: null as unknown } }));
vi.mock("../services/session", async importOriginal => {
  const actual = await importOriginal<typeof import("../services/session")>();
  return {
    ...actual,
    currentUser: {
      get value() {
        return session.user;
      },
    },
  };
});

describe("community feed", () => {
  afterEach(() => {
    currentRouteState.value = undefined;
    document.body.innerHTML = "";
    session.user = null;
  });

  it("offers the community's tags as a post filter", async () => {
    const data = {
      community: {
        community_view: {
          community: { id: 1, name: "news", title: "News" },
          tags: [{ id: 7, name: "questions", display_name: "Questions" }],
        },
      },
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/c/:name",
          component: Community,
          meta: { routeData: { data } },
        },
      ],
    });
    await router.push("/c/news?tagId=7");
    await router.isReady();
    const app = createApp(Community);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(host.textContent).toContain("Tags");
    expect(host.textContent).toContain("Questions");
    const tagLabel = Array.from(host.querySelectorAll("label")).find(label =>
      label.textContent?.includes("Tags"),
    );
    (tagLabel?.querySelector(".var-select") as HTMLElement | null)?.click();
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("Questions"),
    );
    const allOption = Array.from(
      document.body.querySelectorAll(".var-option"),
    ).find(option => option.textContent?.trim() === "All");
    (allOption as HTMLElement | undefined)?.click();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.tagId).toBeUndefined(),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("provides community search, moderation history, posting and moderator links", async () => {
    const data = {
      community: {
        community_view: {
          can_mod: true,
          community: {
            id: 1,
            name: "news",
            title: "News",
            visibility: "public",
            posting_restricted_to_mods: false,
          },
          tags: [],
        },
        moderators: [{ moderator: { id: 3, name: "mod", local: true } }],
      },
      myUser: {
        local_user_view: { banned: false, local_user: { admin: false } },
      },
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/c/:name",
          component: Community,
          meta: { routeData: { data } },
        },
        { path: "/modlog", component: { template: "<div />" } },
        { path: "/c/:name/settings", component: { template: "<div />" } },
        { path: "/create_post", component: { template: "<div />" } },
        { path: "/search", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/c/news");
    await router.isReady();
    const app = createApp(Community);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(host.querySelector('a[href="/modlog?communityId=1"]')).toBeNull();
    expect(host.querySelector('a[href="/c/news/settings"]')).toBeNull();
    const more = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "More",
    );
    expect(more).toBeDefined();
    more?.click();
    await vi.waitFor(() => {
      const menu = document.querySelector<HTMLElement>(
        ".community-actions-menu",
      );
      expect(
        menu?.closest<HTMLElement>(".var-menu__menu")?.style.display,
      ).not.toBe("none");
    });
    expect(
      document.querySelector('a[href="/modlog?communityId=1"]'),
    ).not.toBeNull();
    expect(document.querySelector('a[href="/c/news/settings"]')).not.toBeNull();
    expect(
      Array.from(host.querySelectorAll("button")).some(
        button => button.textContent?.trim() === "Create post",
      ),
    ).toBe(true);
    expect(host.querySelector('a[href="/u/mod"]')).not.toBeNull();
    const input = host.querySelector<HTMLInputElement>(
      'input[aria-label="Search"]',
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(input, "topic");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input
      .closest("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/search?q=topic&communityId=1",
      ),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("keeps a public community with approval joining visible and shows feed hiding", async () => {
    const data = {
      community: {
        community_view: {
          can_mod: false,
          community: {
            id: 1,
            name: "news",
            title: "News",
            access_policy: "public",
            require_login: false,
            federated: true,
            directory_visible: true,
            hide_from_aggregate_feeds: true,
            join_policy: "approval",
          },
          community_actions: {},
          tags: [],
        },
      },
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/c/:name",
          component: Community,
          meta: { routeData: { data } },
        },
      ],
    });
    await router.push("/c/news");
    await router.isReady();
    const app = createApp(Community);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector("form .filter-panel")).not.toBeNull();
    expect(host.textContent).toContain("Public");
    expect(host.textContent).toContain("Approval required");
    expect(host.textContent).toContain(
      "Posts from this community do not appear in the All or Local feeds.",
    );
    expect(host.textContent).not.toContain("This community is private");

    app.unmount();
    router.options.history.destroy();
  });

  it("hides content and shows private guidance without an accepted follow", async () => {
    const data = {
      community: {
        community_view: {
          can_mod: false,
          community: {
            id: 1,
            name: "news",
            title: "News",
            access_policy: "private",
            require_login: false,
            federated: true,
            directory_visible: true,
            hide_from_aggregate_feeds: false,
            join_policy: "approval",
          },
          community_actions: {},
          tags: [],
        },
      },
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/c/:name",
          component: Community,
          meta: { routeData: { data } },
        },
      ],
    });
    await router.push("/c/news");
    await router.isReady();
    const app = createApp(Community);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector("form.filters")).toBeNull();
    expect(host.textContent).toContain(
      "You don't have permission to view this community.",
    );
    expect(host.textContent).toContain("This community is private");
    expect(host.textContent).toContain("sidebar of private communities");

    app.unmount();
    router.options.history.destroy();
  });

  it("passes the current site id to community actions for non-owned ban checks", async () => {
    session.user = {
      local_user_view: {
        person: { id: 1, name: "admin" },
        local_user: { id: 1, admin: true },
      },
    } as never;
    const data = {
      community: {
        community_view: {
          can_mod: true,
          community: {
            id: 1,
            name: "remote",
            title: "Remote",
            local: false,
            visibility: "public",
            posting_restricted_to_mods: false,
          },
          community_actions: {},
          tags: [],
        },
        moderators: [],
      },
      site: {
        site_view: {
          local_site: { id: 1 },
          site: { name: "Example" },
        },
      },
      myUser: {
        local_user_view: {
          person: { id: 1, name: "admin" },
          banned: false,
          local_user: { admin: true },
        },
      },
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/c/:name",
          component: Community,
          meta: { routeData: { data } },
        },
      ],
    });
    await router.push("/c/remote");
    await router.isReady();
    const app = createApp(Community);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "More")
      ?.click();
    await vi.waitFor(() =>
      expect(
        Array.from(document.querySelectorAll("button")).some(
          button => button.textContent?.trim() === "Ban community",
        ),
      ).toBe(true),
    );
    expect(
      Array.from(document.querySelectorAll("button")).some(
        button => button.textContent?.trim() === "Purge community",
      ),
    ).toBe(false);

    app.unmount();
    router.options.history.destroy();
  });
});
