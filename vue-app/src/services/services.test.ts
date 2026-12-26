import { afterEach, describe, expect, it, vi } from "vitest";
import { getDefaultOptions } from "date-fns";

import { ApiError, apiFetch, apiSend, lemmyApi, loginWithCookie } from "./api";
import {
  applyStartupLanguage,
  createBootstrapLocalization,
  createLocalization,
  getSiteLanguageName,
} from "./localization";
import { renderMarkdown, renderMarkdownWithoutImages } from "./markdown";
import { getPreference, setPreference } from "./preferences";
import {
  beginSessionNavigation,
  clearNavigationUserCache,
  clearSession,
  currentUser,
  currentUserStatus,
  effectiveUserPreferences,
  loadCurrentUser,
  loadNavigationCurrentUser,
  login,
  logout,
  refreshCurrentUser,
  updateCurrentUserCollections,
  updateCurrentUserPerson,
  updateCurrentUserSettings,
  validateSession,
} from "./session";
import {
  beginSiteNavigation,
  clearSharedSiteCache,
  loadSharedSite,
  refreshSharedSite,
  setSharedSite,
  setSharedSiteSettings,
  setSharedSiteView,
  sharedSiteIdentity,
  sharedSiteSettings,
  updateSharedSiteIdentity,
} from "./site";
import { unreadCounts } from "./unread";

describe("Vue service adapters", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.localStorage.clear();
    clearSession();
    clearSharedSiteCache();
    clearNavigationUserCache();
    setSharedSiteSettings(undefined);
  });

  it("uses the same-origin API and includes browser-managed credentials", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ site: "Lemmy" }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch<{ site: string }>("/api/v4/site")).resolves.toEqual({
      site: "Lemmy",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/site",
      expect.objectContaining({
        credentials: "same-origin",
      }),
    );
  });

  it("keeps lowercase enum values for the Lemmy v4 API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [], next_page: null }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      lemmyApi.getPosts({ type_: "local", sort: "new" }),
    ).resolves.toMatchObject({ state: "success" });

    const requestUrl = new URL(
      String(fetchMock.mock.calls[0][0]),
      window.location.href,
    );
    expect(requestUrl.pathname).toBe("/api/v4/post/list");
    expect(requestUrl.searchParams.get("type_")).toBe("local");
    expect(requestUrl.searchParams.get("sort")).toBe("new");
  });

  it("validates sessions using the HttpOnly cookie and handles anonymous sessions", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "not_logged_in" }), {
          status: 401,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(validateSession()).resolves.toBe(true);
    await expect(validateSession()).resolves.toBe(false);
    expect(fetchMock.mock.calls.map(call => call[0])).toEqual([
      "/api/v4/account/validate_auth",
      "/api/v4/account/validate_auth",
    ]);
  });

  it("derives preferences from the loaded account and resets them on logout and account change", async () => {
    setSharedSiteSettings({
      default_post_listing_type: "subscribed",
      default_post_listing_mode: "card",
    });
    expect(effectiveUserPreferences.value).toMatchObject({
      show_avatars: true,
      show_nsfw: false,
      default_listing_type: "subscribed",
      post_listing_mode: "card",
    });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true }), { status: 200 }),
        ),
    );
    await validateSession();

    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValueOnce({
      state: "success",
      data: {
        local_user_view: {
          local_user: {
            show_avatars: false,
            show_nsfw: true,
            default_listing_type: "all",
            post_listing_mode: "small_card",
            auto_mark_fetched_posts_as_read: true,
          },
        },
      },
    } as never);
    await validateSession();
    await loadCurrentUser();
    expect(currentUserStatus.value).toBe("authenticated");
    expect(effectiveUserPreferences.value).toMatchObject({
      show_avatars: false,
      show_nsfw: true,
      default_listing_type: "all",
      post_listing_mode: "small_card",
      auto_mark_fetched_posts_as_read: true,
    });

    vi.spyOn(lemmyApi, "logout").mockResolvedValue({
      state: "success",
    } as never);
    await logout();
    expect(currentUserStatus.value).toBe("anonymous");
    expect(effectiveUserPreferences.value).toMatchObject({
      show_avatars: true,
      show_nsfw: false,
      default_listing_type: "subscribed",
      post_listing_mode: "card",
    });

    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValueOnce({
      state: "success",
      data: {
        local_user_view: {
          local_user: { show_avatars: true, show_nsfw: false },
        },
      },
    } as never);
    await loadCurrentUser();
    expect(effectiveUserPreferences.value.show_avatars).toBe(true);
    expect(effectiveUserPreferences.value.show_nsfw).toBe(false);
  });

  it("force refreshes a cached account and clears account state when the session expires", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true }), { status: 200 }),
        ),
    );
    await validateSession();
    const getMyUser = vi
      .spyOn(lemmyApi, "getMyUser")
      .mockResolvedValueOnce({
        state: "success",
        data: {
          local_user_view: {
            person: { id: 1, name: "alice" },
            local_user: { show_avatars: true },
          },
        },
      } as never)
      .mockResolvedValueOnce({
        state: "success",
        data: {
          local_user_view: {
            person: { id: 2, name: "bob" },
            local_user: { show_avatars: false },
          },
        },
      } as never)
      .mockResolvedValueOnce({
        state: "failed",
        err: new ApiError("not_logged_in", 401),
      } as never);

    await loadCurrentUser();
    expect(currentUser.value?.local_user_view.person.id).toBe(1);
    await refreshCurrentUser();
    expect(currentUser.value?.local_user_view.person.id).toBe(2);
    expect(effectiveUserPreferences.value.show_avatars).toBe(false);
    expect(getMyUser).toHaveBeenCalledTimes(2);

    unreadCounts.value = {
      notificationCount: 3,
      communityInvitationCount: 2,
      reportCount: 1,
      registrationApplicationCount: 1,
      pendingFollowCount: 1,
    };
    await expect(refreshCurrentUser()).resolves.toBeUndefined();
    expect(currentUser.value).toBeUndefined();
    expect(currentUserStatus.value).toBe("anonymous");
    expect(unreadCounts.value.notificationCount).toBe(0);
    expect(getMyUser).toHaveBeenCalledTimes(3);
  });

  it("shares site and account lookups within one navigation generation", async () => {
    const getSite = vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: {} },
    } as never);
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { id: 1, name: "alice" },
          local_user: { id: 1 },
        },
      },
    } as never);

    beginSiteNavigation(1);
    beginSessionNavigation(1);
    await Promise.all([loadSharedSite(), loadSharedSite()]);
    await Promise.all([
      loadNavigationCurrentUser(),
      loadNavigationCurrentUser(),
    ]);
    expect(getSite).toHaveBeenCalledOnce();
    expect(getMyUser).toHaveBeenCalledOnce();

    await refreshSharedSite();
    await refreshCurrentUser();
    expect(getSite).toHaveBeenCalledTimes(2);
    expect(getMyUser).toHaveBeenCalledTimes(2);
    await loadSharedSite();
    await loadNavigationCurrentUser();
    expect(getSite).toHaveBeenCalledTimes(2);
    expect(getMyUser).toHaveBeenCalledTimes(2);

    beginSiteNavigation(2);
    beginSessionNavigation(2);
    await loadSharedSite();
    await loadNavigationCurrentUser();
    expect(getSite).toHaveBeenCalledTimes(3);
    expect(getMyUser).toHaveBeenCalledTimes(3);
  });

  it("clears the navigation account cache when the session ends", async () => {
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { id: 2, name: "bob" },
          local_user: { id: 2 },
        },
      },
    } as never);
    beginSessionNavigation(4);

    await loadNavigationCurrentUser();
    clearSession();
    await loadNavigationCurrentUser();

    expect(getMyUser).toHaveBeenCalledTimes(2);
  });

  it("keeps cached navigation account data aligned after account mutations", async () => {
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { id: 3, name: "carol" },
          local_user: { id: 3, show_avatars: true },
        },
      },
    } as never);
    beginSessionNavigation(5);

    await loadNavigationCurrentUser();
    updateCurrentUserSettings({ show_avatars: false });
    const cached = await loadNavigationCurrentUser();

    expect(cached?.local_user_view.local_user.show_avatars).toBe(false);
    expect(getMyUser).toHaveBeenCalledOnce();
  });

  it("invalidates cached navigation site data after site mutations", async () => {
    const getSite = vi
      .spyOn(lemmyApi, "getSite")
      .mockResolvedValueOnce({
        state: "success",
        data: {
          site_view: {
            site: { name: "Before" },
            local_site: { content_warning: "Old" },
          },
        },
      } as never)
      .mockResolvedValueOnce({
        state: "success",
        data: {
          site_view: {
            site: { name: "After" },
            local_site: { content_warning: "New" },
          },
        },
      } as never);
    beginSiteNavigation(6);

    await loadSharedSite();
    updateSharedSiteIdentity({ name: "Updated" });
    await loadSharedSite();

    expect(getSite).toHaveBeenCalledTimes(2);
    expect(sharedSiteIdentity.value?.name).toBe("After");
  });

  it("falls back to the bundled English catalog when startup language loading fails", async () => {
    const localization = await createBootstrapLocalization();
    expect(localization.language).toBe("en");
    expect(localization.t("login")).toBe("Login");

    await applyStartupLanguage(localization, "fr", async () => {
      throw new Error("Translation chunk unavailable.");
    });

    expect(localization.language).toBe("en");
    expect(localization.t("login")).toBe("Login");
  });

  it("updates the shared profile, collections, and site identity without a reload", async () => {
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
          person: { id: 4, name: "alice", avatar: undefined },
          local_user: { id: 4 },
        },
        discussion_languages: [1],
        keyword_blocks: ["old"],
      },
    } as never);
    await loadCurrentUser();
    updateCurrentUserPerson({ avatar: "https://example.test/avatar.png" });
    updateCurrentUserCollections({
      discussion_languages: [1, 2],
      keyword_blocks: ["new"],
    });
    expect(currentUser.value?.local_user_view.person.avatar).toBe(
      "https://example.test/avatar.png",
    );
    expect(currentUser.value?.discussion_languages).toEqual([1, 2]);
    expect(currentUser.value?.keyword_blocks).toEqual(["new"]);

    setSharedSite({
      site_view: {
        site: { name: "Before", icon: "https://example.test/old.png" },
        local_site: { content_warning: "Warning" },
      },
    } as never);
    setSharedSiteView({
      site: {
        name: "After",
        icon: "https://example.test/new.png",
        content_warning: "",
      },
      local_site: {},
    } as never);
    expect(sharedSiteIdentity.value?.name).toBe("After");
    expect(sharedSiteSettings.value?.content_warning).toBe("");
  });

  it("uses the cookie-setting login compatibility route without exposing a token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      loginWithCookie({ username_or_email: "person", password: "secret" }),
    ).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v3/user/login",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
      }),
    );
  });

  it("does not read successful responses that include a replacement JWT", async () => {
    const response = new Response(JSON.stringify({ jwt: "must-not-be-read" }), {
      status: 200,
    });
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetchMock);

    await apiSend("/api/v4/account/auth/change_password", {
      method: "PUT",
      body: JSON.stringify({ new_password: "secret" }),
    });

    expect(response.bodyUsed).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/account/auth/change_password",
      expect.objectContaining({ method: "PUT", credentials: "same-origin" }),
    );
  });

  it("persists account display preferences through the backend settings route", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      lemmyApi.saveUserSettings({
        interface_language: "zh-TW",
        theme: "dark",
        post_listing_mode: "small_card",
        show_nsfw: false,
      }),
    ).resolves.toMatchObject({ state: "success" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/account/settings/save",
      expect.objectContaining({
        method: "PUT",
        credentials: "same-origin",
        body: JSON.stringify({
          interface_language: "zh-TW",
          theme: "dark",
          post_listing_mode: "small_card",
          show_nsfw: false,
        }),
      }),
    );
  });

  it("establishes and validates a cookie session without storing an auth token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      login({ username_or_email: "person", password: "secret" }),
    ).resolves.toBeUndefined();
    expect(fetchMock.mock.calls.map(call => call[0])).toEqual([
      "/api/v3/user/login",
      "/api/v4/account/validate_auth",
    ]);
    expect(window.localStorage.length).toBe(0);
  });

  it("loads English translations and persists display preferences", async () => {
    const i18n = await createLocalization("en");
    expect(i18n.t("post")).toBe("post");
    setPreference("video_muted", "true");
    expect(getPreference("video_muted")).toBe("true");
  });

  it("loads a non-English bundle on demand", async () => {
    const i18n = await createLocalization("zh-TW");
    expect(i18n.t("more")).toBe("更多");
    expect(getDefaultOptions().locale?.code).toBe("zh-TW");
  });

  it("shows language names instead of locale codes", () => {
    const siteLanguages = [
      { code: "en", name: "English" },
      { code: "zh", name: "Chinese" },
      { code: "pt-BR", name: "Portuguese (Brazil)" },
    ];
    expect(getSiteLanguageName("en", siteLanguages)).toBe("English");
    expect(getSiteLanguageName("zh-TW", siteLanguages)).toBe("Chinese");
    expect(getSiteLanguageName("pt_BR", siteLanguages)).toBe(
      "Portuguese (Brazil)",
    );
    expect(getSiteLanguageName("ja", siteLanguages)).toBe("ja");
  });

  it("renders safe Markdown with Lemmy links, spoiler blocks, and optional images", () => {
    const rendered = renderMarkdown(
      "!community@example.org\n\n::: spoiler Secret\nhidden\n:::\n\n<script>alert(1)</script>",
    );
    expect(rendered).toContain('href="/c/community@example.org"');
    expect(rendered).toContain("<details><summary>Secret</summary>");
    expect(rendered).not.toContain("<script>");
    expect(
      renderMarkdownWithoutImages("![alt](https://example.org/image.png)"),
    ).not.toContain("<img");
  });

  it("renders BBCode inline formatting and nested tags", () => {
    const rendered = renderMarkdown(
      "[b]bold[/b] [i]italic[/i] [u]under[/u] [s]strike[/s]\n\n[b]bold [i]italic[/i][/b]\n\n[b]@user_name[/b]",
    );

    expect(rendered).toContain('<span class="bbcode-b">bold</span>');
    expect(rendered).toContain('<span class="bbcode-i">italic</span>');
    expect(rendered).toContain('<span class="bbcode-u">under</span>');
    expect(rendered).toContain('<span class="bbcode-s">strike</span>');
    expect(rendered).toContain(
      '<span class="bbcode-b">bold <span class="bbcode-i">italic</span></span>',
    );
    expect(rendered).toContain('<a href="/u/user_name" class="user-link"');
  });

  it("leaves escaped BBCode tags as text", () => {
    const rendered = renderMarkdown("\\[b]literal\\[/b]");

    expect(rendered).toContain("[b]literal[/b]");
    expect(rendered).not.toContain("bbcode-b");
  });

  it("renders BBCode links and email addresses", () => {
    const rendered = renderMarkdown(
      "[url]https://example.org/path[/url]\n\n[url=https://example.org]named[/url]\n\n[url][b]https://example.org[/b][/url]\n\n[url]not a url[/url]\n\n[email]alice@example.org[/email]",
    );

    expect(rendered).toContain('<a href="https://example.org/path"');
    expect(rendered).toContain(">https://example.org/path</a>");
    expect(rendered).toContain('<a href="https://example.org"');
    expect(rendered).toContain(">named</a>");
    expect(rendered).toContain(
      '<span class="bbcode-b">https://example.org</span></a>',
    );
    expect(rendered).toContain(">not a url</p>");
    expect(rendered).not.toContain('href="not');
    expect(rendered).toContain('<a href="mailto:alice@example.org"');
    expect(rendered).toContain(">alice@example.org</a>");
  });

  it("renders BBCode images and removes them from the no-image renderer", () => {
    const rendered = renderMarkdown("[img]https://example.org/image.png[/img]");

    expect(rendered).toContain('<img src="https://example.org/image.png"');
    expect(rendered).toContain('alt=""');
    expect(
      renderMarkdownWithoutImages("[img]https://example.org/image.png[/img]"),
    ).not.toContain("<img");
  });

  it("renders BBCode code blocks and keeps fenced BBCode verbatim", () => {
    const inline = renderMarkdown("use [code]x++[/code] now");
    expect(inline).toContain("<code");
    expect(inline).not.toContain("[code]");

    const block = renderMarkdown("[code]\nx++\ny++\n[/code]");
    expect(block).toContain("<pre><code");
    expect(block).toContain("++");
    expect(block).not.toContain("[code]");

    const ticks = String.fromCharCode(96).repeat(3);
    const fenced = renderMarkdown(
      ticks + "text\n[quote]hello[/quote]\n" + ticks,
    );
    expect(fenced).toContain("[quote]hello[/quote]");
    expect(fenced).not.toContain('class="bbcode-quote"');
  });

  it("renders BBCode quotes and details blocks", () => {
    const quote = renderMarkdown("[quote]\nhello\n[/quote]");
    expect(quote).toContain('<blockquote class="bbcode-quote">');
    expect(quote).toContain("<p>hello</p>");

    const authored = renderMarkdown('[quote="alice, post:1"]\nhello\n[/quote]');
    expect(authored).toContain('<div class="bbcode-quote-author">');
    expect(authored).toContain('href="/u/alice"');
    expect(authored).toContain('class="user-link"');
    expect(authored).toContain("alice</a>");
    expect(authored).toContain('href="/comment/1"');
    expect(authored).toContain('class="bbcode-quote-source"');
    expect(authored).toContain("↗</a>");
    expect(authored).not.toContain("post:1");

    const sourced = renderMarkdown(
      '[quote="alice, post:1, topic:2"]\nhello\n[/quote]',
    );
    expect(sourced).toContain('href="/post/2/1"');
    expect(sourced).not.toContain("topic:2");

    const topicOnly = renderMarkdown(
      '[quote="alice, topic:2"]\nhello\n[/quote]',
    );
    expect(topicOnly).toContain('href="/post/2"');

    const remote = renderMarkdown(
      '[quote="username:alice@example.org, post:1"]\nhello\n[/quote]',
    );
    expect(remote).toContain('href="/u/alice%40example.org"');
    expect(remote).toContain("alice@example.org</a>");

    const nested = renderMarkdown(
      "[quote]\na\n\n[quote]\nb\n[/quote]\n[/quote]",
    );
    expect((nested.match(/class="bbcode-quote"/g) ?? []).length).toBe(2);
    expect(nested).toContain("<p>b</p>");

    const details = renderMarkdown("[details=Summary]\nbody\n[/details]");
    expect(details).toContain("<details>");
    expect(details).toContain("<summary>");
    expect(details).toContain("Summary</summary>");
    expect(details).toContain("<p>body</p>");
  });

  it("sanitizes BBCode content and attributes", () => {
    const rendered = renderMarkdown(
      '[quote="<script>alert(1)</script>"]\nbody\n[/quote]\n\n[url=javascript:alert(1)]x[/url]\n\n[img]javascript:alert(1)[/img]',
    );

    expect(rendered).not.toContain("<script>");
    expect(rendered).not.toContain('href="javascript:');
    expect(rendered).not.toContain('src="javascript:');
  });

  it("keeps Markdown features alongside BBCode", () => {
    const rendered = renderMarkdown(
      "**bold** and [b]bbcode[/b]\n\n!community@example.org\n\n::: spoiler Secret\nhidden\n:::\n\n| A | B |\n| - | - |\n| x | ~~y~~ |\n\n- [x] done",
    );

    expect(rendered).toContain("<strong>bold</strong>");
    expect(rendered).toContain('<span class="bbcode-b">bbcode</span>');
    expect(rendered).toContain('href="/c/community@example.org"');
    expect(rendered).toContain("<details><summary>Secret</summary>");
    expect(rendered).toContain('<table class="table">');
    expect(rendered).toContain("<s>y</s>");
    expect(rendered).toContain('class="task-list-item"');
  });

  it("links local and remote user mentions in Markdown content", () => {
    const rendered = renderMarkdown(
      "@misaka4e21，找@user_name，也找@雪乃、@あや_1 和 @한글。远程用户 @alice@example.org。",
    );

    expect(rendered).toContain(
      '<a href="/u/misaka4e21" class="user-link" rel="noopener noreferrer nofollow">@misaka4e21</a>',
    );
    expect(rendered).toContain(
      '<a href="/u/user_name" class="user-link" rel="noopener noreferrer nofollow">@user_name</a>',
    );
    expect(rendered).toContain(
      '<a href="/u/%E9%9B%AA%E4%B9%83" class="user-link" rel="noopener noreferrer nofollow">@雪乃</a>',
    );
    expect(rendered).toContain(
      '<a href="/u/%E3%81%82%E3%82%84_1" class="user-link" rel="noopener noreferrer nofollow">@あや_1</a>',
    );
    expect(rendered).toContain(
      '<a href="/u/%ED%95%9C%EA%B8%80" class="user-link" rel="noopener noreferrer nofollow">@한글</a>',
    );
    expect(rendered).toContain('href="/u/alice@example.org"');
  });

  it("renders GFM tables and strikethrough with hard line breaks", () => {
    const rendered = renderMarkdown(
      "first line\nsecond line\n\n- [x] done\n- [ ] next\n\n| A | B |\n| - | - |\n| x | ~~y~~ |",
    );
    expect(rendered).toContain("first line<br />");
    expect(rendered).toContain('<table class="table">');
    expect(rendered).toContain("<s>y</s>");
    expect(rendered).toContain('class="task-list-item"');
    expect(rendered).toContain("☑");
  });
});
