import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createWebHistory } from "vue-router";
import { nextTick } from "vue";

import {
  createAppRouter,
  currentRouteState,
  installationReturnPath,
  loadCursorPage,
  navigationPending,
  reloadCurrentRoute,
  routeRecords,
} from "./router";
import { lemmyApi } from "./services/api";
import { getInstallationAdminMe } from "./services/installationAdmin";
import { clearInstallationSession } from "./services/installationAdminSession";
import {
  clearSession,
  loadCurrentUser,
  sessionState,
} from "./services/session";

describe("Vue route table", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearInstallationSession();
    window.sessionStorage.clear();
  });

  it("routes users according to setup and registration state", async () => {
    const site = vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: false } }, admins: [] },
    } as never);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 401 })),
    );
    const router = createAppRouter(createWebHistory());
    await router.push("/communities");
    expect(router.currentRoute.value.path).toBe("/setup");
    site.mockResolvedValue({
      state: "success",
      data: {
        site_view: {
          local_site: { site_setup: true, registration_mode: "closed" },
        },
        admins: [{}],
      },
    } as never);
    await router.push("/signup");
    expect(router.currentRoute.value.path).toBe("/");
    await router.push("/setup");
    expect(router.currentRoute.value.path).toBe("/");
    router.options.history.destroy();
  }, 10_000);

  it("contains every page path from the current client route table", () => {
    const paths = routeRecords
      .filter(route => route.name !== "not-found")
      .map(route => route.path);

    expect(paths).toHaveLength(38);
    expect(paths).toContain("/site");
    expect(paths).toContain("/community_invitations");
    expect(paths).toContain("/post/:post_id/:comment_id?");
    expect(paths).toContain("/embed/post/:post_id");
    expect(paths).toContain("/activitypub/externalInteraction");
    expect(paths).toContain("/oauth/callback");
    expect(paths).toContain("/admin/users/:person_id");
    expect(paths).toContain("/installation");
    expect(paths).toContain("/installation/login");
  });

  it("redirects unauthenticated deployment routes without site API calls", async () => {
    const getSite = vi.spyOn(lemmyApi, "getSite");
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "not_logged_in" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const router = createAppRouter(createMemoryHistory());

    await router.push("/installation?tab=audit");

    expect(router.currentRoute.value.name).toBe("installation-login");
    expect(router.currentRoute.value.query.prev).toBe(
      "/installation?tab=audit",
    );
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/installation/me",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(getSite).not.toHaveBeenCalled();
    expect(getMyUser).not.toHaveBeenCalled();
  });

  it("validates the cookie deployment session and skips site lookup on direct navigation and reload", async () => {
    const admin = {
      id: 1,
      username: "operator",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: null,
    };
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(JSON.stringify(admin), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const getSite = vi.spyOn(lemmyApi, "getSite");
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser");
    clearInstallationSession();
    const firstRouter = createAppRouter(createMemoryHistory());

    await firstRouter.push("/installation?tab=audit");
    expect(firstRouter.currentRoute.value.name).toBe("installation-admin");
    expect(firstRouter.currentRoute.value.query.tab).toBe("audit");
    expect(currentRouteState.value).toMatchObject({
      fullPath: "/installation?tab=audit",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/installation/me",
      expect.objectContaining({
        headers: {},
        credentials: "same-origin",
        cache: "no-store",
      }),
    );

    clearInstallationSession();
    const reloadedRouter = createAppRouter(createMemoryHistory());
    await reloadedRouter.push("/installation?tab=audit");
    expect(reloadedRouter.currentRoute.value.name).toBe("installation-admin");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getSite).not.toHaveBeenCalled();
    expect(getMyUser).not.toHaveBeenCalled();
  });

  it("rejects an invalid deployment session without changing site session state", async () => {
    const siteSessionBefore = sessionState.value;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "not_logged_in" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const getSite = vi.spyOn(lemmyApi, "getSite");
    clearInstallationSession();
    const router = createAppRouter(createMemoryHistory());

    await router.push("/installation?tab=settings");

    expect(router.currentRoute.value.name).toBe("installation-login");
    expect(router.currentRoute.value.query.prev).toBe(
      "/installation?tab=settings",
    );
    expect(window.sessionStorage.length).toBe(0);
    expect(getSite).not.toHaveBeenCalled();
    expect(sessionState.value).toBe(siteSessionBefore);
  });

  it("restricts deployment return paths to installation routes", () => {
    expect(installationReturnPath("/installation?tab=audit")).toBe(
      "/installation?tab=audit",
    );
    expect(installationReturnPath("/installation/login?prev=x")).toBe(
      "/installation",
    );
    expect(installationReturnPath("https://evil.example/installation")).toBe(
      "/installation",
    );
    expect(installationReturnPath("//evil.example/installation")).toBe(
      "/installation",
    );
    expect(installationReturnPath("/admin")).toBe("/installation");
    expect(installationReturnPath("/installation-evil")).toBe("/installation");
  });

  it("redirects a 401 from an active deployment page to deployment sign-in once", async () => {
    const admin = {
      id: 1,
      username: "operator",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: null,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(admin), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "not_logged_in" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    clearInstallationSession();
    const router = createAppRouter(createMemoryHistory());
    await router.push("/installation?tab=audit");
    const siteSessionBefore = sessionState.value;
    const replace = vi.spyOn(router, "replace");

    await expect(getInstallationAdminMe()).rejects.toMatchObject({
      status: 401,
    });
    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe("installation-login"),
    );

    expect(replace).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith({
      name: "installation-login",
      query: { prev: "/installation?tab=audit" },
    });
    expect(sessionState.value).toBe(siteSessionBefore);
  });

  it("resolves the administrator user detail route and runs its loader", async () => {
    const detailRoute = routeRecords.find(route => route.name === "admin-user");
    if (!detailRoute) throw new Error("Admin user route is missing");
    const originalMeta = detailRoute.meta;
    const loader = vi.fn().mockResolvedValue({ user: { person: { id: 11 } } });
    detailRoute.meta = { ...detailRoute.meta, load: loader };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: {
        site_view: {
          local_site: { site_setup: true },
        },
        admins: [{}],
      },
    } as never);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 200 })),
    );
    const router = createAppRouter(createWebHistory());
    try {
      await router.push("/admin/users/11");
      expect(router.currentRoute.value.name).toBe("admin-user");
      expect(router.currentRoute.value.params.person_id).toBe("11");
      expect(loader).toHaveBeenCalledOnce();
      expect(currentRouteState.value).toMatchObject({
        data: { user: { person: { id: 11 } } },
      });
    } finally {
      detailRoute.meta = originalMeta;
      router.options.history.destroy();
    }
  });

  it("renders direct and parameterized URLs, and follows browser back navigation", async () => {
    const router = createAppRouter(createWebHistory());

    await router.push("/c/fediverse");
    await router.isReady();
    expect(router.currentRoute.value.name).toBe("community");
    expect(router.currentRoute.value.params.name).toBe("fediverse");

    await router.push("/post/42/7?sort=old");
    expect(router.currentRoute.value.name).toBe("post");
    expect(router.currentRoute.value.query.sort).toBe("old");

    router.back();
    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe("/c/fediverse");
    });
    await router.push("/embed/post/42");
    expect(router.currentRoute.value.name).toBe("embed-post");
    expect(router.currentRoute.value.meta.embed).toBe(true);
    router.options.history.destroy();
  });

  it("redirects unauthenticated protected routes to login with their return URL", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 401 })),
    );
    const router = createAppRouter(createWebHistory());

    await router.push("/settings?tab=account");
    await router.isReady();

    expect(router.currentRoute.value.name).toBe("login");
    expect(router.currentRoute.value.query.prev).toBe("/settings?tab=account");
    router.options.history.destroy();
  });

  it("awaits route data before rendering the destination", async () => {
    const homeRoute = routeRecords.find(route => route.name === "home");
    if (!homeRoute) throw new Error("Home route is missing");
    const originalLoader = homeRoute.meta?.load;
    const loader = vi.fn().mockResolvedValue({ posts: ["loaded post"] });
    homeRoute.meta = { ...homeRoute.meta, load: loader };
    const router = createAppRouter(createWebHistory());

    await router.push("/?sort=New");

    expect(loader).toHaveBeenCalledOnce();
    expect(currentRouteState.value).toMatchObject({
      query: { sort: "New" },
      data: { posts: ["loaded post"] },
    });
    homeRoute.meta = { ...homeRoute.meta, load: originalLoader };
    router.options.history.destroy();
  });

  it("reloads the current route data without changing the URL", async () => {
    const homeRoute = routeRecords.find(route => route.name === "home");
    if (!homeRoute) throw new Error("Home route is missing");
    const originalLoader = homeRoute.meta?.load;
    const loader = vi
      .fn()
      .mockResolvedValueOnce({ posts: ["first"] })
      .mockResolvedValueOnce({ posts: ["refreshed"] });
    homeRoute.meta = { ...homeRoute.meta, load: loader };
    const router = createAppRouter(createWebHistory());
    try {
      await router.push("/?sort=new");
      const fullPath = router.currentRoute.value.fullPath;
      await reloadCurrentRoute(router);
      expect(router.currentRoute.value.fullPath).toBe(fullPath);
      expect(loader).toHaveBeenCalledTimes(2);
      expect(currentRouteState.value).toMatchObject({
        fullPath,
        data: { posts: ["refreshed"] },
      });
    } finally {
      homeRoute.meta = { ...homeRoute.meta, load: originalLoader };
      router.options.history.destroy();
    }
  });

  it("reloads subscribed communities when login returns to the directory", async () => {
    let authenticated = false;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async () => {
        if (!authenticated)
          return new Response(JSON.stringify({ error: "not_logged_in" }), {
            status: 401,
          });
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
        });
      }),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockImplementation(async () => {
      if (!authenticated) {
        return {
          state: "failed",
          err: new Error("not_logged_in"),
        } as never;
      }
      return {
        state: "success",
        data: {
          local_user_view: {
            person: { id: 4, name: "alice" },
            local_user: { id: 4 },
          },
        },
      } as never;
    });
    const list = vi
      .spyOn(lemmyApi, "listCommunities")
      .mockImplementation(async () =>
        authenticated
          ? ({
              state: "success",
              data: { items: [{ community: { id: 7, name: "subscribed" } }] },
            } as never)
          : ({ state: "success", data: { items: [] } } as never),
      );
    const router = createAppRouter(createWebHistory());
    try {
      await router.push("/communities?listingType=subscribed");
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ type_: "subscribed" }),
      );
      expect(currentRouteState.value).toMatchObject({
        fullPath: "/communities?listingType=subscribed",
        data: { communities: { items: [] } },
      });

      await router.push({
        name: "login",
        query: { prev: "/communities?listingType=subscribed" },
      });
      authenticated = true;
      await router.replace("/communities?listingType=subscribed");

      expect(list).toHaveBeenCalledTimes(2);
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ type_: "subscribed" }),
      );
      expect(currentRouteState.value).toMatchObject({
        fullPath: "/communities?listingType=subscribed",
        data: {
          communities: {
            items: [{ community: { id: 7, name: "subscribed" } }],
          },
        },
      });
    } finally {
      router.options.history.destroy();
    }
  });

  it("keeps the successful data when repeated post navigation is interrupted", async () => {
    const post = routeRecords.find(route => route.name === "post")!;
    const originalMeta = post.meta;
    const resolvers: Array<(value: unknown) => void> = [];
    post.meta = {
      ...post.meta,
      load: () => new Promise(resolve => resolvers.push(resolve)),
    };
    const router = createAppRouter(createWebHistory());
    try {
      const first = router.push("/post/42");
      await vi.waitFor(() => expect(resolvers).toHaveLength(1));
      const second = router.push("/post/42");
      await vi.waitFor(() => expect(resolvers).toHaveLength(2));
      resolvers[1]({ post: "loaded" });
      await second;
      resolvers[0]({ post: "outdated" });
      await first;
      expect(currentRouteState.value).toMatchObject({
        fullPath: "/post/42",
        data: { post: "loaded" },
      });
    } finally {
      post.meta = originalMeta;
      router.options.history.destroy();
    }
  });

  it("keeps the loading indicator while a newer navigation is pending", async () => {
    const post = routeRecords.find(route => route.name === "post")!;
    const originalMeta = post.meta;
    const resolvers: Array<(value: unknown) => void> = [];
    post.meta = {
      ...post.meta,
      load: () => new Promise(resolve => resolvers.push(resolve)),
    };
    const router = createAppRouter(createWebHistory());
    try {
      const first = router.push("/post/41");
      await vi.waitFor(() => expect(resolvers).toHaveLength(1));
      const second = router.push("/post/42");
      await vi.waitFor(() => expect(resolvers).toHaveLength(2));
      resolvers[0]({ post: "outdated" });
      await first;
      expect(navigationPending.value).toBe(true);
      resolvers[1]({ post: "current" });
      await second;
      expect(navigationPending.value).toBe(false);
    } finally {
      post.meta = originalMeta;
      router.options.history.destroy();
    }
  });

  it("appends cursor pages when infinite scrolling is enabled", async () => {
    const homeRoute = routeRecords.find(route => route.name === "home");
    if (!homeRoute) throw new Error("Home route is missing");
    const originalLoader = homeRoute.meta?.load;
    homeRoute.meta = {
      ...homeRoute.meta,
      load: async route => ({
        myUser: {
          local_user_view: {
            local_user: { infinite_scroll_enabled: true },
          },
        },
        posts: {
          items: [route.query.cursor ? "page two" : "page one"],
          prev_page: route.query.cursor ? "cursor-one" : undefined,
          next_page: route.query.cursor ? undefined : "cursor-two",
        },
      }),
    };
    currentRouteState.value = undefined;
    const router = createAppRouter(createWebHistory());

    await router.push("/?sort=new");
    const initialUrl = router.currentRoute.value.fullPath;
    await loadCursorPage(router, router.currentRoute.value, "cursor-two");

    expect(router.currentRoute.value.fullPath).toBe(initialUrl);
    expect(currentRouteState.value).toMatchObject({
      data: {
        posts: {
          items: ["page one", "page two"],
          next_page: undefined,
        },
      },
    });

    homeRoute.meta = { ...homeRoute.meta, load: originalLoader };
    router.options.history.destroy();
  });

  it.each(["success", "error"])(
    "does not let a late cursor %s overwrite a new route",
    async outcome => {
      const home = routeRecords.find(route => route.name === "home")!;
      const community = routeRecords.find(route => route.name === "community")!;
      const homeMeta = home.meta;
      const communityMeta = community.meta;
      let finish!: (value: unknown) => void;
      let fail!: (reason: Error) => void;
      const pending = new Promise((resolve, reject) => {
        finish = resolve;
        fail = reject;
      });
      home.meta = {
        ...home.meta,
        load: async route =>
          route.query.cursor
            ? pending
            : {
                posts: { items: ["first"], next_page: "next" },
              },
      };
      community.meta = {
        ...community.meta,
        load: async () => ({ community: "destination" }),
      };
      const router = createAppRouter(createWebHistory());
      try {
        await router.push("/");
        const page = loadCursorPage(router, router.currentRoute.value, "next");
        await router.push("/c/destination");
        if (outcome === "success") finish({ posts: { items: ["late"] } });
        else fail(new Error("late failure"));
        await page;
        expect(currentRouteState.value).toMatchObject({
          fullPath: "/c/destination",
          data: { community: "destination" },
        });
        expect(currentRouteState.value?.loadError).toBeUndefined();
      } finally {
        home.meta = homeMeta;
        community.meta = communityMeta;
        router.options.history.destroy();
      }
    },
  );

  it("keeps loaded cursor data and stores an inline error when a later page fails", async () => {
    const home = routeRecords.find(route => route.name === "home")!;
    const originalMeta = home.meta;
    home.meta = {
      ...originalMeta,
      load: async route =>
        route.query.cursor
          ? Promise.reject(new Error("Next page failed"))
          : { posts: { items: ["first"], next_page: "next" } },
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    const router = createAppRouter(createMemoryHistory());
    try {
      await router.push("/");
      await loadCursorPage(router, router.currentRoute.value, "next");

      expect(currentRouteState.value).toMatchObject({
        fullPath: "/",
        data: { posts: { items: ["first"], next_page: "next" } },
        cursorError: { message: "Next page failed", cursor: "next" },
      });
      expect(currentRouteState.value?.loadError).toBeUndefined();
    } finally {
      home.meta = originalMeta;
      router.options.history.destroy();
    }
  });

  it("keeps the current page when manual cursor navigation fails and loads it on retry", async () => {
    const home = routeRecords.find(route => route.name === "home")!;
    const originalMeta = home.meta;
    let failNext = true;
    home.meta = {
      ...originalMeta,
      load: async route => {
        if (route.query.cursor === "next") {
          if (failNext) throw new Error("Page two failed");
          return { posts: { items: ["page two"], prev_page: "first" } };
        }
        return { posts: { items: ["page one"], next_page: "next" } };
      },
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    const router = createAppRouter(createMemoryHistory());
    try {
      await router.push("/?sort=new");
      await router.push("/?sort=new&cursor=next");

      expect(router.currentRoute.value.fullPath).toBe("/?sort=new");
      expect(currentRouteState.value).toMatchObject({
        fullPath: "/?sort=new",
        data: { posts: { items: ["page one"], next_page: "next" } },
        cursorError: { message: "Page two failed", cursor: "next" },
      });
      expect(currentRouteState.value?.loadError).toBeUndefined();

      failNext = false;
      await router.push("/?sort=new&cursor=next");
      expect(router.currentRoute.value.fullPath).toBe("/?sort=new&cursor=next");
      expect(currentRouteState.value).toMatchObject({
        data: { posts: { items: ["page two"] } },
      });
      expect(currentRouteState.value?.cursorError).toBeUndefined();
    } finally {
      home.meta = originalMeta;
      router.options.history.destroy();
    }
  });

  it("keeps full-page errors for cross-route load failures", async () => {
    const home = routeRecords.find(route => route.name === "home")!;
    const community = routeRecords.find(route => route.name === "community")!;
    const homeMeta = home.meta;
    const communityMeta = community.meta;
    home.meta = {
      ...home.meta,
      load: async () => ({ posts: { items: ["first"], next_page: "next" } }),
    };
    community.meta = {
      ...community.meta,
      load: async () => {
        throw new Error("Destination failed");
      },
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    const router = createAppRouter(createMemoryHistory());
    try {
      await router.push("/");
      await router.push("/c/destination");

      expect(router.currentRoute.value.path).toBe("/c/destination");
      expect(currentRouteState.value?.loadError).toBe("Destination failed");
    } finally {
      home.meta = homeMeta;
      community.meta = communityMeta;
      router.options.history.destroy();
    }
  });

  it("restores infinite-scroll pages and scroll position when browser history returns", async () => {
    window.history.replaceState({}, "", "/");
    const home = routeRecords.find(route => route.name === "home")!;
    const community = routeRecords.find(route => route.name === "community")!;
    const homeMeta = home.meta;
    const communityMeta = community.meta;
    let homeLoads = 0;
    home.meta = {
      ...home.meta,
      load: async route => {
        homeLoads += 1;
        if (route.query.cursor === "next")
          return {
            posts: {
              items: ["second"],
              prev_page: "first",
              next_page: "third",
            },
          };
        if (route.query.cursor === "third")
          return { posts: { items: ["third"], prev_page: "second" } };
        return { posts: { items: ["first"], next_page: "next" } };
      },
    };
    community.meta = {
      ...community.meta,
      load: async () => ({ community: "destination" }),
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.stubGlobal("scrollY", 640);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    const router = createAppRouter(createWebHistory());
    try {
      await router.push("/?sort=new");
      await loadCursorPage(router, router.currentRoute.value, "next");
      expect(currentRouteState.value?.data).toMatchObject({
        posts: { items: ["first", "second"], next_page: "third" },
      });

      await router.push("/c/destination");
      scrollTo.mockClear();
      router.back();
      await vi.waitFor(() =>
        expect(router.currentRoute.value.fullPath).toBe("/?sort=new"),
      );
      await vi.waitFor(() =>
        expect(currentRouteState.value?.data).toMatchObject({
          posts: { items: ["first", "second"], next_page: "third" },
        }),
      );
      expect(homeLoads).toBe(2);
      await vi.waitFor(() => expect(scrollTo).toHaveBeenCalled());
      expect(
        scrollTo.mock.calls[scrollTo.mock.calls.length - 1]?.[0],
      ).toMatchObject({ top: 640 });

      await loadCursorPage(router, router.currentRoute.value, "third");
      expect(currentRouteState.value?.data).toMatchObject({
        posts: { items: ["first", "second", "third"] },
      });
      expect(homeLoads).toBe(3);
    } finally {
      home.meta = homeMeta;
      community.meta = communityMeta;
      router.options.history.destroy();
      window.history.replaceState({}, "", "/");
    }
  });

  it("restores cached scroll position when browser history has no saved scroll", async () => {
    window.history.replaceState({}, "", "/");
    const home = routeRecords.find(route => route.name === "home")!;
    const community = routeRecords.find(route => route.name === "community")!;
    const homeMeta = home.meta;
    const communityMeta = community.meta;
    let homeLoads = 0;
    home.meta = {
      ...home.meta,
      load: async route => {
        homeLoads += 1;
        return route.query.cursor
          ? { posts: { items: ["second"], prev_page: "first" } }
          : { posts: { items: ["first"], next_page: "next" } };
      },
    };
    community.meta = {
      ...community.meta,
      load: async () => ({ community: "destination" }),
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.stubGlobal("scrollY", 480);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    const router = createAppRouter(createMemoryHistory());
    try {
      await router.push("/?sort=new");
      await loadCursorPage(router, router.currentRoute.value, "next");
      await router.push("/c/destination");
      scrollTo.mockClear();
      window.dispatchEvent(new PopStateEvent("popstate"));
      router.back();

      await vi.waitFor(() =>
        expect(router.currentRoute.value.fullPath).toBe("/?sort=new"),
      );
      await vi.waitFor(() =>
        expect(currentRouteState.value?.data).toMatchObject({
          posts: { items: ["first", "second"] },
        }),
      );
      expect(homeLoads).toBe(2);
      await vi.waitFor(() => expect(scrollTo).toHaveBeenCalled());
      expect(
        scrollTo.mock.calls[scrollTo.mock.calls.length - 1]?.[0],
      ).toMatchObject({ top: 480 });
    } finally {
      home.meta = homeMeta;
      community.meta = communityMeta;
      router.options.history.destroy();
      window.history.replaceState({}, "", "/");
    }
  });

  it("starts from the first page when a feed filter changes", async () => {
    const home = routeRecords.find(route => route.name === "home")!;
    const originalMeta = home.meta;
    const calls: Array<{ sort?: unknown; cursor?: unknown }> = [];
    home.meta = {
      ...home.meta,
      load: async route => {
        calls.push({ sort: route.query.sort, cursor: route.query.cursor });
        return {
          posts: {
            items: [
              `${String(route.query.sort)}:${String(route.query.cursor ?? "first")}`,
            ],
            next_page: route.query.cursor ? undefined : "next",
          },
        };
      },
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    const router = createAppRouter(createMemoryHistory());
    try {
      await router.push("/?sort=new");
      await loadCursorPage(router, router.currentRoute.value, "next");
      await router.push("/?sort=old");

      expect(calls.at(-1)).toEqual({ sort: "old", cursor: undefined });
      expect(currentRouteState.value?.data).toMatchObject({
        posts: { items: ["old:first"], next_page: "next" },
      });
    } finally {
      home.meta = originalMeta;
      router.options.history.destroy();
    }
  });

  it("discards cached pages when the account changes", async () => {
    window.history.replaceState({}, "", "/");
    const home = routeRecords.find(route => route.name === "home")!;
    const community = routeRecords.find(route => route.name === "community")!;
    const homeMeta = home.meta;
    const communityMeta = community.meta;
    let homeLoads = 0;
    home.meta = {
      ...home.meta,
      load: async route => {
        homeLoads += 1;
        return route.query.cursor
          ? { posts: { items: ["second"], prev_page: "first" } }
          : { posts: { items: ["first"], next_page: "next" } };
      },
    };
    community.meta = {
      ...community.meta,
      load: async () => ({ community: "destination" }),
    };
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { id: 7, name: "alice" },
          local_user: { id: 7 },
        },
      },
    } as never);
    await loadCurrentUser();
    const router = createAppRouter(createWebHistory());
    try {
      await router.push("/?sort=new");
      await loadCursorPage(router, router.currentRoute.value, "next");
      await router.push("/c/destination");
      clearSession();
      await nextTick();
      router.back();

      await vi.waitFor(() =>
        expect(router.currentRoute.value.fullPath).toBe("/?sort=new"),
      );
      await vi.waitFor(() =>
        expect(currentRouteState.value?.data).toMatchObject({
          posts: { items: ["first"], next_page: "next" },
        }),
      );
      expect(homeLoads).toBe(3);
    } finally {
      home.meta = homeMeta;
      community.meta = communityMeta;
      router.options.history.destroy();
      window.history.replaceState({}, "", "/");
      clearSession();
    }
  });
});
