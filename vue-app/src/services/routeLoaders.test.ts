import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { lemmyApi } from "./api";
import {
  loadCommunities,
  loadCommunity,
  loadCommunitySettings,
  loadHome,
  loadInstances,
  loadMultiCommunities,
  loadPostDiscussion,
  loadExternalInteraction,
  loadPostCreateOptions,
  loadSignupOptions,
  loadProfile,
  loadSearch,
  loadAccountSettings,
  loadNotifications,
  loadPrivateMessageRecipient,
  loadSetupOptions,
  loadReports,
  loadModlog,
  loadRegistrationApplications,
  loadPostEmbed,
  loadAdminSettings,
  loadCommunityInvitations,
} from "./routeLoaders";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    { path: "/c/:name", component: { template: "<div />" } },
    { path: "/m/:name", component: { template: "<div />" } },
    { path: "/post/:post_id/:comment_id?", component: { template: "<div />" } },
    { path: "/comment/:comment_id", component: { template: "<div />" } },
    { path: "/u/:username", component: { template: "<div />" } },
    {
      path: "/create_private_message/:recipient_id",
      component: { template: "<div />" },
    },
    { path: "/modlog/:communityId?", component: { template: "<div />" } },
    {
      path: "/registration_applications",
      component: { template: "<div />" },
    },
    { path: "/embed/post/:post_id", component: { template: "<div />" } },
  ],
});

function route(path: string) {
  return router.resolve(path) as never;
}

function success<T>(data: T) {
  return { state: "success", data } as never;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("route data loaders", () => {
  it("loads pending community invitations with community and issuer names", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            invitations: [
              {
                id: 1,
                community_id: 5,
                recipient_id: 2,
                issuer_id: 9,
                status: "pending",
                published_at: "2026-12-05T00:00:00Z",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({
        community_view: {
          community: { id: 5, name: "news", title: "News" },
        },
      }),
    );
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({
        person_view: {
          person: { id: 9, name: "mod", display_name: "Mod" },
        },
      }),
    );

    await expect(loadCommunityInvitations()).resolves.toEqual({
      invitations: [
        expect.objectContaining({
          id: 1,
          communityName: "News",
          issuerName: "Mod",
        }),
      ],
    });
  });

  it("uses fallback labels when invitation names cannot be resolved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            invitations: [
              {
                id: 2,
                community_id: 5,
                recipient_id: 2,
                issuer_id: 9,
                status: "pending",
                published_at: "2026-12-05T00:00:00Z",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue({
      state: "failed",
    } as never);

    await expect(loadCommunityInvitations()).resolves.toEqual({
      invitations: [
        expect.objectContaining({
          communityName: "#5",
          issuerName: undefined,
        }),
      ],
    });
  });

  it("returns an empty invitation list", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ invitations: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    await expect(loadCommunityInvitations()).resolves.toEqual({
      invitations: [],
    });
  });

  it("uses the account or site default post sort on the home feed", async () => {
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: { default_post_sort_type: "hot" } } }),
    );
    const getUser = vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({
        local_user_view: { local_user: { default_post_sort_type: "top" } },
      }),
    );
    const posts = vi
      .spyOn(lemmyApi, "getPosts")
      .mockResolvedValue(success({ items: [] }));

    await loadHome(route("/"));
    expect(posts).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: "top" }),
    );
    getUser.mockResolvedValue({ state: "failed" } as never);
    await loadHome(route("/"));
    expect(posts).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: "hot" }),
    );
    await loadHome(route("/?sort=old"));
    expect(posts).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: "old" }),
    );
  });

  it("loads home comments using URL scope, sort, time range, and cursor", async () => {
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: {} } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValue(success({ items: [], next_page: "next" }));

    await loadHome(
      route(
        "/?postOrCommentType=comment&listingType=subscribed&sort=top&time=1days&showRead=false&cursor=cursor-1",
      ),
    );

    expect(getComments).toHaveBeenCalledWith(
      expect.objectContaining({
        type_: "subscribed",
        sort: "top",
        time_range_seconds: 86400,
        show_read: false,
        page_cursor: "cursor-1",
        limit: 20,
      }),
    );
  });

  it("preserves community discussion filters and cursors", async () => {
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({ community_view: {} }),
    );
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValue(success({ items: [] }));

    await loadCommunity(
      route(
        "/c/fediverse?postOrCommentType=comment&sort=old&time=6hours&cursor=cursor-2",
      ),
    );

    expect(getComments).toHaveBeenCalledWith(
      expect.objectContaining({
        community_name: "fediverse",
        sort: "old",
        time_range_seconds: 21600,
        page_cursor: "cursor-2",
        limit: 20,
      }),
    );
  });

  it("passes the community tag filter to the post listing", async () => {
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({ community_view: {} }),
    );
    const getPosts = vi
      .spyOn(lemmyApi, "getPosts")
      .mockResolvedValue(success({ items: [] }));
    await loadCommunity(route("/c/fediverse?tagId=7"));
    expect(getPosts).toHaveBeenCalledWith(
      expect.objectContaining({ community_name: "fediverse", tag_id: 7 }),
    );
  });

  it("uses saved community feed preferences when the URL has no overrides", async () => {
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({ community_view: {} }),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: { default_post_sort_type: "hot" } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({
        local_user_view: {
          local_user: {
            default_post_sort_type: "top",
            default_post_time_range_seconds: 3600,
            show_read_posts: false,
            hide_posts_with_media: true,
          },
        },
      }),
    );
    const getPosts = vi
      .spyOn(lemmyApi, "getPosts")
      .mockResolvedValue(success({ items: [] }));
    await loadCommunity(route("/c/fediverse"));
    expect(getPosts).toHaveBeenCalledWith(
      expect.objectContaining({
        sort: "top",
        time_range_seconds: 3600,
        show_read: false,
        hide_posts_with_media: true,
      }),
    );
    await loadCommunity(
      route("/c/fediverse?sort=old&showRead=true&hidePostsWithMedia=false"),
    );
    expect(getPosts).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sort: "old",
        show_read: true,
        hide_posts_with_media: false,
      }),
    );
  });

  it("uses saved multi-community feed sort and time defaults", async () => {
    vi.spyOn(lemmyApi, "getMultiCommunity").mockResolvedValue(
      success({ multi_community_view: {} }),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: { default_post_sort_type: "hot" } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({
        local_user_view: {
          local_user: {
            default_post_sort_type: "top",
            default_post_time_range_seconds: 3600,
          },
        },
      }),
    );
    const getPosts = vi
      .spyOn(lemmyApi, "getPosts")
      .mockResolvedValue(success({ items: [] }));
    const { loadMultiCommunity } = await import("./routeLoaders");
    await loadMultiCommunity(route("/m/news"));
    expect(getPosts).toHaveBeenCalledWith(
      expect.objectContaining({
        multi_community_name: "news",
        sort: "top",
        time_range_seconds: 3600,
      }),
    );
  });

  it("loads subscribed communities with the selected sort and cursor", async () => {
    const list = vi
      .spyOn(lemmyApi, "listCommunities")
      .mockResolvedValue(success({ items: [] }));
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: {} } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);

    await loadCommunities(
      route(
        "/communities?listingType=subscribed&sort=subscribers&cursor=cursor-5",
      ),
    );

    expect(list).toHaveBeenCalledWith({
      type_: "subscribed",
      sort: "subscribers",
      page_cursor: "cursor-5",
      limit: 20,
    });
  });

  it("loads subscribed multi-communities with the selected ordering and cursor", async () => {
    const list = vi
      .spyOn(lemmyApi, "listMultiCommunities")
      .mockResolvedValue(success({ items: [] }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: {} } }),
    );

    await loadMultiCommunities(
      route(
        "/multi_communities?listingType=subscribed&sort=name_desc&cursor=cursor-3",
      ),
    );

    expect(list).toHaveBeenCalledWith({
      type_: "subscribed",
      sort: "name_desc",
      page_cursor: "cursor-3",
      limit: 20,
    });
  });

  it("passes instance status and domain filters with pagination", async () => {
    const list = vi
      .spyOn(lemmyApi, "getFederatedInstances")
      .mockResolvedValue(success({ items: [] }));

    await loadInstances(
      route(
        "/instances?kind=blocked&domain_filter=example.org&cursor=cursor-4",
      ),
    );

    expect(list).toHaveBeenCalledWith({
      kind: "blocked",
      domain_filter: "example.org",
      page_cursor: "cursor-4",
      limit: 20,
    });
  });

  it("preserves every search filter and cursor in the backend request", async () => {
    const search = vi.spyOn(lemmyApi, "search").mockResolvedValue(
      success({
        posts: [],
        comments: [],
        communities: [],
        persons: [],
        multi_communities: [],
        next_page: "next",
      }),
    );
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({ community_view: {} }),
    );
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: {} }),
    );
    await loadSearch(
      route(
        "/search?q=remote%20object&type=posts&listingType=local&titleOnly=true&postUrlOnly=true&communityId=8&creatorId=13&cursor=cursor-7",
      ),
    );
    expect(search).toHaveBeenCalledWith({
      search_term: "remote object",
      type_: "posts",
      listing_type: "local",
      title_only: true,
      post_url_only: true,
      community_id: 8,
      creator_id: 13,
      page_cursor: "cursor-7",
      limit: 20,
    });
  });

  it("does not call search before a query is submitted", async () => {
    const search = vi.spyOn(lemmyApi, "search");
    await expect(loadSearch(route("/search"))).resolves.toEqual({
      searchTerm: "",
      response: undefined,
    });
    expect(search).not.toHaveBeenCalled();
  });

  it("loads the signed-in account profile for settings", async () => {
    const settings = { local_user_view: { local_user: { theme: "dark" } } };
    const getMyUser = vi
      .spyOn(lemmyApi, "getMyUser")
      .mockResolvedValue(success(settings));
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ all_languages: [] }),
    );
    await expect(loadAccountSettings()).resolves.toEqual({
      myUser: settings,
      allLanguages: [],
    });
    expect(getMyUser).toHaveBeenCalledOnce();
  });

  it("loads the selected notification type and unread page", async () => {
    const list = vi
      .spyOn(lemmyApi, "listNotifications")
      .mockResolvedValue(success({ items: [], next_page: "next" }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({ local_user_view: { person: { id: 12 } } }),
    );
    await loadNotifications(
      route(
        "/notifications?type=mention&unreadOnly=true&cursor=notifications-next",
      ),
    );
    expect(list).toHaveBeenCalledWith({
      type_: "mention",
      unread_only: true,
      page_cursor: "notifications-next",
      limit: 20,
    });
  });

  it("loads a post for the standalone embed route", async () => {
    const getPost = vi
      .spyOn(lemmyApi, "getPost")
      .mockResolvedValue(success({ post_view: { post: { id: 81 } } }));
    await expect(loadPostEmbed(route("/embed/post/81"))).resolves.toEqual({
      post_view: { post: { id: 81 } },
    });
    expect(getPost).toHaveBeenCalledWith({ id: 81 });
  });

  it("loads report queues with type, unresolved, community-rule, and cursor filters", async () => {
    const reports = vi
      .spyOn(lemmyApi, "listReports")
      .mockResolvedValue(success({ items: [], next_page: "next" }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    await loadReports(
      route(
        "/reports?type=comments&unresolved=false&showCommunityRules=true&cursor=report-page-2",
      ),
    );
    expect(reports).toHaveBeenCalledWith({
      unresolved_only: false,
      type_: "comments",
      show_community_rule_violations: true,
      page_cursor: "report-page-2",
      limit: 20,
    });
  });

  it("loads the modlog with route context and filters", async () => {
    const getModlog = vi
      .spyOn(lemmyApi, "getModlog")
      .mockResolvedValue(success({ items: [], next_page: "next" }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    await loadModlog(
      route(
        "/modlog?communityId=42&actionType=mod_remove_post&modId=9&userId=11&cursor=modlog-next",
      ),
    );
    expect(getModlog).toHaveBeenCalledWith({
      community_id: 42,
      mod_person_id: 9,
      other_person_id: 11,
      post_id: undefined,
      comment_id: undefined,
      bulk_action_parent_id: undefined,
      type_: "mod_remove_post",
      page_cursor: "modlog-next",
      limit: 20,
      show_bulk: false,
    });
  });

  it("forwards the community ban action filter to the modlog request", async () => {
    const getModlog = vi
      .spyOn(lemmyApi, "getModlog")
      .mockResolvedValue(success({ items: [] }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    await loadModlog(route("/modlog?actionType=admin_ban_community"));
    expect(getModlog).toHaveBeenCalledWith(
      expect.objectContaining({ type_: "admin_ban_community" }),
    );
  });

  it("loads community followers only for authorized community managers", async () => {
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({ community_view: { community: { id: 8 }, can_mod: true } }),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(success({ site_view: {} }));
    const listPersons = vi
      .spyOn(lemmyApi, "listPersons")
      .mockResolvedValue(success({ items: [], next_page: "followers-next" }));
    const result = await loadCommunitySettings(
      route("/c/news/settings?cursor=followers-cursor"),
    );
    expect(listPersons).toHaveBeenCalledWith({
      community_id: 8,
      page_cursor: "followers-cursor",
      limit: 20,
    });
    expect(result.followers?.next_page).toBe("followers-next");
  });

  it("returns follower API errors to the community manager", async () => {
    vi.spyOn(lemmyApi, "getCommunity").mockResolvedValue(
      success({ community_view: { community: { id: 8 }, can_mod: true } }),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(success({ site_view: {} }));
    vi.spyOn(lemmyApi, "listPersons").mockResolvedValue({
      state: "failed",
      err: new Error("Follower list unavailable."),
    } as never);
    const result = await loadCommunitySettings(route("/c/news/settings"));
    expect(result.followersError).toBe("Follower list unavailable.");
  });

  it("loads the unread registration application queue for administrators", async () => {
    const list = vi
      .spyOn(lemmyApi, "listRegistrationApplications")
      .mockResolvedValue(success({ items: [], next_page: "next" }));
    const admin = { local_user_view: { local_user: { admin: true } } };
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(success(admin));
    const result = await loadRegistrationApplications(
      route("/registration_applications?view=unread&cursor=application-next"),
    );
    expect(list).toHaveBeenCalledWith({
      unread_only: true,
      page_cursor: "application-next",
      limit: 20,
    });
    expect(result.myUser).toEqual(admin);
  });

  it("loads site configuration, instance policy, and custom emojis for administration", async () => {
    const site = vi
      .spyOn(lemmyApi, "getSite")
      .mockResolvedValue(success({ site_view: {} }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({ local_user_view: { local_user: { admin: true } } }),
    );
    const instances = vi
      .spyOn(lemmyApi, "getFederatedInstances")
      .mockResolvedValue(success({ items: [] }));
    const emojis = vi
      .spyOn(lemmyApi, "listCustomEmojis")
      .mockResolvedValue(success({ custom_emojis: [] }));
    const result = await loadAdminSettings();
    expect(site).toHaveBeenCalledOnce();
    expect(instances).toHaveBeenCalledWith({ kind: "all", limit: 20 });
    expect(emojis).toHaveBeenCalledWith({});
    expect(result.emojis).toEqual({ custom_emojis: [] });
  });

  it("loads a private message recipient by account id", async () => {
    const lookup = vi
      .spyOn(lemmyApi, "getPersonDetails")
      .mockResolvedValue(success({ person_view: { person: { id: 18 } } }));
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "failed",
    } as never);
    await expect(
      loadPrivateMessageRecipient(route("/create_private_message/18")),
    ).resolves.toEqual({
      person_view: { person: { id: 18 } },
      site: undefined,
    });
    expect(lookup).toHaveBeenCalledWith({ person_id: 18 });
  });

  it("loads first-run CAPTCHA only for a signed-out setup flow", async () => {
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ captcha_enabled: true, site_view: { local_site: {} } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    const getCaptcha = vi
      .spyOn(lemmyApi, "getCaptcha")
      .mockResolvedValue(success({ ok: { uuid: "setup-captcha" } }));
    const result = await loadSetupOptions();
    expect(result.captcha).toEqual({ ok: { uuid: "setup-captcha" } });
    expect(getCaptcha).toHaveBeenCalledOnce();
  });

  it("resolves comment permalinks to the parent post and loads its discussion", async () => {
    const getPost = vi
      .spyOn(lemmyApi, "getPost")
      .mockResolvedValue(success({ post_view: { post: { id: 42 } } }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValue(success({ items: [] }));
    vi.spyOn(lemmyApi, "getComment").mockResolvedValue(
      success({ comment_view: { comment: { id: 23, post_id: 42 } } }),
    );
    const result = await loadPostDiscussion(
      route("/comment/23?sort=old&maxDepth=4&cursor=cursor-8"),
    );
    expect(getPost).toHaveBeenCalledWith({ id: undefined, comment_id: 23 });
    expect(getComments).toHaveBeenCalledWith({
      post_id: 42,
      type_: "all",
      sort: "old",
      parent_id: 23,
      max_depth: 4,
      page_cursor: "cursor-8",
      limit: 50,
    });
    expect(result.focusCommentId).toBe(23);
    expect(result.comments.items).toEqual([
      { comment: { id: 23, post_id: 42 } },
    ]);
  });

  it("keeps the post and focused comment when the replies request fails", async () => {
    const post = { post_view: { post: { id: 42 } } };
    const getPost = vi
      .spyOn(lemmyApi, "getPost")
      .mockResolvedValue(success(post));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "failed",
    } as never);
    const comment = { id: 23, post_id: 42 };
    vi.spyOn(lemmyApi, "getComment").mockResolvedValue(
      success({ comment_view: { comment } }),
    );
    vi.spyOn(lemmyApi, "getComments").mockRejectedValue(
      new Error("Replies unavailable"),
    );

    await expect(
      loadPostDiscussion(route("/post/42#comment-23")),
    ).resolves.toMatchObject({
      post,
      focusCommentId: 23,
      comments: { items: [{ comment }] },
      commentsError: "Replies unavailable",
    });
    expect(getPost).toHaveBeenCalledWith({ id: 42 });
  });

  it("keeps the linked post when the comment belongs to another discussion", async () => {
    const post = { post_view: { post: { id: 42 } } };
    vi.spyOn(lemmyApi, "getPost").mockResolvedValue(success(post));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getComment").mockResolvedValue(
      success({ comment_view: { comment: { id: 23, post_id: 99 } } }),
    );
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValue(success({ items: [] }));

    await expect(
      loadPostDiscussion(route("/post/42/23?cursor=other")),
    ).resolves.toMatchObject({
      post,
      focusCommentId: undefined,
      comments: { items: [] },
      commentsError: "This comment belongs to another post.",
    });
    expect(getComments).toHaveBeenCalledWith(
      expect.objectContaining({
        post_id: 42,
        parent_id: undefined,
        page_cursor: undefined,
      }),
    );
  });

  it("rejects invalid discussion and embed identifiers before requesting a post", async () => {
    const getPost = vi.spyOn(lemmyApi, "getPost");
    await expect(loadPostDiscussion(route("/post/1e2"))).rejects.toThrow(
      "Invalid post identifier",
    );
    await expect(loadPostDiscussion(route("/comment/0"))).rejects.toThrow(
      "Invalid comment identifier",
    );
    await expect(loadPostEmbed(route("/embed/post/0x10"))).rejects.toThrow(
      "Invalid post identifier",
    );
    expect(getPost).not.toHaveBeenCalled();
  });

  it("loads a flat comment view without a tree depth cap", async () => {
    vi.spyOn(lemmyApi, "getPost").mockResolvedValue(
      success({ post_view: { post: { id: 42 } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "failed",
    } as never);
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValue(success({ items: [] }));
    await loadPostDiscussion(route("/post/42?view=Flat&sort=new"));
    expect(getComments).toHaveBeenCalledWith({
      post_id: 42,
      type_: "all",
      sort: "new",
      parent_id: undefined,
      max_depth: undefined,
      page_cursor: undefined,
      limit: 50,
    });
  });

  it("keeps permalink targets visible when an ancestor is unavailable", async () => {
    vi.spyOn(lemmyApi, "getPost").mockResolvedValue(
      success({ post_view: { post: { id: 42 } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "failed",
    } as never);
    vi.spyOn(lemmyApi, "getComments").mockResolvedValue(success({ items: [] }));
    vi.spyOn(lemmyApi, "getComment")
      .mockResolvedValueOnce(
        success({
          comment_view: { comment: { id: 23, post_id: 42, path: "0.5.23" } },
        }),
      )
      .mockRejectedValueOnce(new Error("Parent was deleted."));
    const result = await loadPostDiscussion(route("/comment/23"));
    expect(result.focusCommentId).toBe(23);
    expect(result.comments.items.map(item => item.comment.id)).toEqual([23]);
  });

  it("resolves the target community for a preselected post form", async () => {
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({ site_view: { local_site: {} } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({ local_user_view: {} }),
    );
    const getCommunity = vi
      .spyOn(lemmyApi, "getCommunity")
      .mockResolvedValue(success({ community_view: {} }));
    await loadPostCreateOptions(route("/create_post?communityId=17"));
    expect(getCommunity).toHaveBeenCalledWith({ id: 17 });
  });

  it("resolves remote community URLs for the external interaction flow", async () => {
    const resolve = vi
      .spyOn(lemmyApi, "resolveObject")
      .mockResolvedValue(success({ type_: "community" }));
    await loadExternalInteraction(
      route(
        "/activitypub/externalInteraction?uri=https%3A%2F%2Fremote.example%2Fc%2Fnews",
      ),
    );
    expect(resolve).toHaveBeenCalledWith({ q: "!news@remote.example" });
  });

  it("fetches a registration captcha only when the instance enables it", async () => {
    const getSite = vi
      .spyOn(lemmyApi, "getSite")
      .mockResolvedValue(
        success({ captcha_enabled: true, site_view: { local_site: {} } }),
      );
    const getCaptcha = vi
      .spyOn(lemmyApi, "getCaptcha")
      .mockResolvedValue(success({ ok: { uuid: "captcha-id" } }));
    const result = await loadSignupOptions();
    expect(getSite).toHaveBeenCalledOnce();
    expect(getCaptcha).toHaveBeenCalledOnce();
    expect(result.captcha).toEqual({ ok: { uuid: "captcha-id" } });
  });

  it("prefills a cross-post from its source post URL and details", async () => {
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(success({ site_view: {} }));
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({ local_user_view: { person: { id: 4 } } }),
    );
    const sourcePost = vi
      .spyOn(lemmyApi, "getPost")
      .mockResolvedValue(
        success({ post_view: { post: { id: 17, name: "Shared post" } } }),
      );
    const result = await loadPostCreateOptions(
      route("/create_post?crossPostId=17"),
    );
    expect(sourcePost).toHaveBeenCalledWith({ id: 17 });
    expect(result.crossPost).toEqual({
      post_view: { post: { id: 17, name: "Shared post" } },
    });
  });

  it("loads profile content using its URL content type and cursor", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 28 } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    const listContent = vi
      .spyOn(lemmyApi, "listPersonContent")
      .mockResolvedValue(success({ items: [] }));
    const result = await loadProfile(
      route("/u/fediverse_user?contentType=comments&cursor=profile-page-2"),
    );
    expect(listContent).toHaveBeenCalledWith({
      username: "fediverse_user",
      type_: "comments",
      page_cursor: "profile-page-2",
      limit: 20,
    });
    expect(result.isMe).toBe(false);
    expect(result.contentType).toBe("comments");
  });

  it("loads the current user's uploads without sending an unsupported content type", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 28 } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({ local_user_view: { person: { id: 28 } } }),
    );
    const listMedia = vi
      .spyOn(lemmyApi, "listMedia")
      .mockResolvedValue(success({ items: [] }));
    const listContent = vi.spyOn(lemmyApi, "listPersonContent");

    const result = await loadProfile(
      route("/u/alice?contentType=uploads&viewType=saved&cursor=media-page-2"),
    );

    expect(listMedia).toHaveBeenCalledWith({
      page_cursor: "media-page-2",
      limit: 20,
    });
    expect(listContent).not.toHaveBeenCalled();
    expect(result.contentType).toBe("uploads");
  });

  it("falls back to all content when another profile requests uploads", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 28 } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
    } as never);
    const listContent = vi
      .spyOn(lemmyApi, "listPersonContent")
      .mockResolvedValue(success({ items: [] }));

    const result = await loadProfile(
      route("/u/fediverse_user?contentType=uploads"),
    );

    expect(listContent).toHaveBeenCalledWith({
      username: "fediverse_user",
      type_: "all",
      page_cursor: undefined,
      limit: 20,
    });
    expect(result.contentType).toBe("all");
  });

  it("loads saved, liked, read, and hidden personal collections from their URL filters", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 28 } } }),
    );
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({ local_user_view: { person: { id: 28 } } }),
    );
    const saved = vi
      .spyOn(lemmyApi, "listPersonSaved")
      .mockResolvedValue(success({ items: [] }));
    const liked = vi
      .spyOn(lemmyApi, "listPersonLiked")
      .mockResolvedValue(success({ items: [] }));
    const read = vi
      .spyOn(lemmyApi, "listPersonRead")
      .mockResolvedValue(success({ items: [] }));
    const hidden = vi
      .spyOn(lemmyApi, "listPersonHidden")
      .mockResolvedValue(success({ items: [] }));

    await loadProfile(
      route("/u/alice?viewType=saved&contentType=posts&cursor=saved-cursor"),
    );
    await loadProfile(
      route("/u/alice?viewType=liked&contentType=comments&cursor=liked-cursor"),
    );
    await loadProfile(route("/u/alice?viewType=read&cursor=read-cursor"));
    await loadProfile(route("/u/alice?viewType=hidden&cursor=hidden-cursor"));

    expect(saved).toHaveBeenCalledWith({
      type_: "posts",
      page_cursor: "saved-cursor",
      limit: 20,
    });
    expect(liked).toHaveBeenCalledWith({
      type_: "comments",
      page_cursor: "liked-cursor",
      limit: 20,
    });
    expect(read).toHaveBeenCalledWith({
      page_cursor: "read-cursor",
      limit: 20,
    });
    expect(hidden).toHaveBeenCalledWith({
      page_cursor: "hidden-cursor",
      limit: 20,
    });
  });
});
