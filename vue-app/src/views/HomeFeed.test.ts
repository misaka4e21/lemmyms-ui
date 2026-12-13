import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import HomeFeed from "./HomeFeed.vue";
import { createLocalization } from "../services/localization";
import { currentRouteState } from "../router";
import { lemmyApi } from "../services/api";

describe("home site notices", () => {
  afterEach(() => {
    currentRouteState.value = undefined;
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  async function mount(
    banned: boolean,
    expires?: string,
    admin = false,
    signedIn = true,
  ) {
    const data = {
      site: {
        site_view: {
          site: {
            name: "Example",
            summary: "Site summary",
            sidebar: "Read **the rules**",
            banner: "https://example.test/banner.png",
          },
          local_site: {
            community_creation_admin_only: true,
            local_users: 35,
            local_posts: 8,
            suggested_multi_community_id: 12,
            default_post_sort_type: "new",
          },
        },
        tagline: { content: "Welcome **everyone**" },
        admins: [{ person: { id: 1, name: "alice" } }],
        all_languages: [{ id: 1, name: "English" }],
        discussion_languages: [1],
        active_plugins: [
          { name: "Example plugin", url: "https://example.com" },
        ],
      },
      myUser: signedIn
        ? {
            my_feed_token: "feed-token",
            local_user_view: {
              banned,
              ban_expires_at: expires,
              local_user: { admin },
            },
            follows: [
              {
                community: {
                  id: 8,
                  name: "news",
                  title: "Remote news",
                  local: false,
                  ap_id: "https://remote.test/c/news",
                },
              },
            ],
            moderates: [{ community: { id: 12 } }],
            multi_community_follows: [
              { multi: { id: 9, name: "topics", local: true } },
            ],
          }
        : undefined,
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: HomeFeed, meta: { routeData: { data } } },
        { path: "/u/:name", component: { template: "<div />" } },
        { path: "/modlog", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
        { path: "/m/:name", component: { template: "<div />" } },
        { path: "/site", component: { template: "<div />" } },
        { path: "/communities", component: { template: "<div />" } },
        { path: "/instances", component: { template: "<div />" } },
        { path: "/search", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const app = createApp(HomeFeed);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    return { app, host, router };
  }

  it("renders the site tagline and the permanent ban warning", async () => {
    const { app, host, router } = await mount(true);
    expect(
      Array.from(host.querySelectorAll("strong"), el => el.textContent),
    ).toContain("everyone");
    expect(host.textContent).toContain("Site summary");
    expect(host.textContent).toContain("Remote news");
    expect(host.querySelector(".site-information")).toBeNull();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "banned",
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("offers the suggested and moderator listings plus the feed RSS link", async () => {
    const { app, host, router } = await mount(false);
    expect(host.textContent).toMatch(/suggested/i);
    expect(host.textContent).toMatch(/moderator view/i);
    expect(host.querySelector("a.rss-link")?.getAttribute("href")).toBe(
      "/feeds/local.xml?sort=new",
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("renders the home rail without a discovery request", async () => {
    const listCommunities = vi.spyOn(lemmyApi, "listCommunities");
    const search = vi.spyOn(lemmyApi, "search");
    const { app, host, router } = await mount(false);
    expect(host.textContent).toContain("Site summary");
    expect(host.textContent).toContain("Remote news");
    expect(listCommunities).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("distinguishes temporary bans and hides the warning for other users", async () => {
    const temporary = await mount(true, "2099-01-01T00:00:00Z");
    expect(
      temporary.host.querySelector('[role="alert"]')?.textContent,
    ).toContain("banned");
    const temporaryText =
      temporary.host.querySelector('[role="alert"]')?.textContent;
    temporary.app.unmount();
    temporary.router.options.history.destroy();
    const permanent = await mount(true);
    expect(
      permanent.host.querySelector('[role="alert"]')?.textContent,
    ).not.toBe(temporaryText);
    permanent.app.unmount();
    permanent.router.options.history.destroy();
    const unbanned = await mount(false);
    expect(unbanned.host.querySelector('[role="alert"]')).toBeNull();
    unbanned.app.unmount();
    unbanned.router.options.history.destroy();
  });
});
