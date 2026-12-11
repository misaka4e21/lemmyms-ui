import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import PostFeed from "./PostFeed.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import {
  clearSession,
  loadCurrentUser,
  updateCurrentUserSettings,
  validateSession,
} from "../services/session";
import { setSharedSiteSettings } from "../services/site";

const post = {
  post: {
    id: 11,
    name: "Sensitive post",
    url: "https://example.test/image.gif",
    thumbnail_url: "https://example.test/image.gif",
    body: "Sensitive body",
    nsfw: true,
    score: 2,
    upvotes: 4,
    downvotes: 1,
    comments: 1,
    published_at: "2026-01-01T00:00:00Z",
  },
  creator: {
    id: 4,
    name: "alice",
    display_name: "Alice",
    local: true,
    avatar: "https://example.test/avatar.png",
  },
  community: {
    id: 8,
    name: "news",
    title: "News",
    nsfw: false,
  },
} as never;

const botPost = {
  post: {
    id: 12,
    name: "Bot post",
    score: 0,
    upvotes: 0,
    downvotes: 0,
    comments: 0,
    published_at: "2026-01-01T00:00:00Z",
    nsfw: false,
  },
  creator: {
    id: 9,
    name: "helper_bot",
    bot_account: true,
    local: true,
  },
  community: { id: 8, name: "news", title: "News", nsfw: false },
} as never;

describe("post feed display preferences", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearSession();
    setSharedSiteSettings(undefined);
  });

  it("links remote authors and communities to their qualified routes", async () => {
    const remote = structuredClone(post as object) as {
      creator: object;
      community: object;
    };
    Object.assign(remote.creator, {
      local: false,
      ap_id: "https://elsewhere.test/u/alice",
    });
    Object.assign(remote.community, {
      local: false,
      ap_id: "https://elsewhere.test/c/news",
    });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
        { path: "/post/:id", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const app = createApp(PostFeed, { posts: [remote as never], mode: "list" });
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(
      host.querySelector('a[href="/u/alice%40elsewhere.test"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('a[href="/c/news%40elsewhere.test"]'),
    ).not.toBeNull();
    app.unmount();
    router.options.history.destroy();
  });

  it("hides sensitive media, disabled avatars, and animated images in feed cards", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true }), { status: 200 }),
        ),
    );
    await validateSession();
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          local_user: {
            show_avatars: false,
            show_media: true,
            show_nsfw: false,
            blur_nsfw: false,
            animated_images_enabled: false,
            open_links_in_new_tab: true,
            show_bot_accounts: false,
            show_score: false,
            show_upvotes: false,
            show_downvotes: "hide",
          },
        },
      },
    } as never);
    await loadCurrentUser();
    const markPostAsRead = vi
      .spyOn(lemmyApi, "markPostAsRead")
      .mockResolvedValueOnce({ state: "success", data: {} } as never)
      .mockResolvedValue({
        state: "failed",
        err: new Error("Read update denied"),
      } as never);
    const markManyPostsAsRead = vi
      .spyOn(lemmyApi, "markManyPostsAsRead")
      .mockResolvedValue({
        state: "success",
        data: { success: true },
      } as never);

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { render: () => h("div") } },
        { path: "/u/:name", component: { render: () => h("div") } },
        { path: "/c/:name", component: { render: () => h("div") } },
        { path: "/post/:id", component: { render: () => h("div") } },
      ],
    });
    await router.push("/");
    await router.isReady();

    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(PostFeed, { posts: [post, botPost], mode: "list" });
    app.component(
      "var-card",
      defineComponent({
        inheritAttrs: false,
        setup(_, { attrs, slots }) {
          return () =>
            h("article", attrs, [
              slots.title?.(),
              slots.default?.(),
              slots.extra?.(),
            ]);
        },
      }),
    );
    app.component(
      "var-button",
      defineComponent({
        props: ["text", "type"],
        setup(_, { slots, attrs }) {
          return () => h("button", attrs, slots.default?.());
        },
      }),
    );
    app.component(
      "var-avatar",
      defineComponent({
        props: ["src"],
        setup(props, { attrs, slots }) {
          return () =>
            h("span", { ...attrs, "data-src": props.src }, slots.default?.());
        },
      }),
    );
    app.component(
      "var-image",
      defineComponent({
        props: ["src", "alt"],
        setup(props, { attrs }) {
          return () => h("img", { ...attrs, src: props.src, alt: props.alt });
        },
      }),
    );
    app.component("var-image-preview", { render: () => h("div") });
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);

    expect(
      host.querySelector(".user-avatar img")?.getAttribute("src"),
    ).toBeUndefined();
    expect(host.textContent).toContain(
      (await createLocalization("en")).t("show_nsfw"),
    );
    expect(host.textContent).not.toContain("Sensitive body");
    expect(host.textContent).not.toContain("Bot post");
    expect(host.textContent).not.toContain("points");
    host.querySelector("button")?.click();
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Sensitive body"),
    );
    expect(host.querySelector(".content-image")).toBeNull();
    updateCurrentUserSettings({ animated_images_enabled: true });
    await vi.waitFor(() =>
      expect(host.querySelector(".content-image")).not.toBeNull(),
    );
    updateCurrentUserSettings({ show_media: false });
    await vi.waitFor(() =>
      expect(host.querySelector(".content-image")).toBeNull(),
    );
    updateCurrentUserSettings({
      show_media: true,
      show_nsfw: true,
      blur_nsfw: true,
      show_bot_accounts: true,
      show_score: true,
      show_upvotes: true,
      show_downvotes: "show",
    });
    await vi.waitFor(() =>
      expect(host.querySelector(".content-image-blurred")).not.toBeNull(),
    );
    expect(host.textContent).toContain("Bot post");
    expect(host.textContent).toContain("points");
    host.querySelector<HTMLButtonElement>('button[aria-label="More"]')?.click();
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('button[aria-label="Mark as read"]'),
      ).not.toBeNull(),
    );
    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Mark as read"]')
      ?.click();
    await vi.waitFor(() =>
      expect(markPostAsRead).toHaveBeenCalledWith({ post_id: 11, read: true }),
    );
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('button[aria-label="Mark as unread"]'),
      ).not.toBeNull(),
    );
    document.body
      .querySelector<HTMLButtonElement>('button[aria-label="Mark as unread"]')
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Read update denied",
      ),
    );
    expect(
      document.body.querySelector('button[aria-label="Mark as unread"]'),
    ).not.toBeNull();
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Mark page as read"))
      ?.click();
    await vi.waitFor(() =>
      expect(markManyPostsAsRead).toHaveBeenCalledWith({
        post_ids: [12],
        read: true,
      }),
    );
    await vi.waitFor(() =>
      expect(
        Array.from(host.querySelectorAll("button")).some(button =>
          button.textContent?.includes("Mark page as read"),
        ),
      ).toBe(false),
    );
    expect(
      host.querySelector<HTMLAnchorElement>(".post-summary > a")?.target,
    ).toBe("_blank");

    updateCurrentUserSettings({ show_avatars: true });
    await vi.waitFor(() =>
      expect(host.querySelector(".user-avatar img")?.getAttribute("src")).toBe(
        "https://example.test/avatar.png",
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
