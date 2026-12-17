import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _InputComponent as Input,
  _IconComponent as Icon,
  _OptionComponent as Option,
  _SegmentedButtonsComponent as SegmentedButtons,
  _SelectComponent as Select,
  _SpaceComponent as Space,
  _UploaderComponent as Uploader,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import AdminSettings from "./AdminSettings.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { listAdminCommunities } from "../services/adminCommunities";

vi.mock("../services/adminCommunities", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../services/adminCommunities")>();
  return {
    ...actual,
    listAdminCommunities: vi.fn().mockResolvedValue({ items: [] }),
    setCommunityBan: vi.fn(),
  };
});

vi.mock("../services/adminSecurity", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../services/adminSecurity")>();
  return {
    ...actual,
    listScreenedIps: vi.fn().mockResolvedValue([]),
    listSecurityLogs: vi.fn().mockResolvedValue({ items: [] }),
  };
});

const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("site administration settings", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    vi.mocked(listAdminCommunities)
      .mockReset()
      .mockResolvedValue({ items: [] });
  });

  it("updates site configuration and rate limits through editSite", async () => {
    const editSite = vi
      .spyOn(lemmyApi, "editSite")
      .mockResolvedValue(success({}));
    const deleteSiteIcon = vi
      .spyOn(lemmyApi, "deleteSiteIcon")
      .mockResolvedValue(success({}));
    const deleteSiteBanner = vi
      .spyOn(lemmyApi, "deleteSiteBanner")
      .mockResolvedValue(success({}));
    vi.spyOn(lemmyApi, "getFederatedInstances")
      .mockResolvedValueOnce(
        success({
          items: [
            {
              instance: { id: 3, domain: "allowed.example" },
              allowed: true,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(success({ items: [] }));
    vi.spyOn(lemmyApi, "listCustomEmojis")
      .mockResolvedValueOnce(
        success({
          custom_emojis: [
            {
              custom_emoji: {
                id: 12,
                shortcode: "wave",
                category: "greetings",
                image_url: "https://example.test/wave.png",
                alt_text: "Waving",
              },
              keywords: [{ custom_emoji_id: 12, keyword: "hello" }],
            },
          ],
        }),
      )
      .mockResolvedValueOnce(success({ custom_emojis: [] }));
    vi.spyOn(lemmyApi, "getSite")
      .mockResolvedValueOnce(
        success({
          admin_oauth_providers: [
            {
              id: 20,
              display_name: "Example ID",
              issuer: "https://id.example",
              authorization_endpoint: "https://id.example/auth",
              token_endpoint: "https://id.example/token",
              userinfo_endpoint: "https://id.example/user",
              id_claim: "sub",
              client_id: "client",
              scopes: "openid email",
              auto_verify_email: true,
              account_linking_enabled: true,
              enabled: true,
              use_pkce: true,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(success({ admin_oauth_providers: [] }));
    const blockInstance = vi
      .spyOn(lemmyApi, "adminBlockInstance")
      .mockResolvedValue(success({}));
    const allowInstance = vi
      .spyOn(lemmyApi, "adminAllowInstance")
      .mockResolvedValue(success({}));
    const editEmoji = vi
      .spyOn(lemmyApi, "editCustomEmoji")
      .mockResolvedValue(success({}));
    const deleteEmoji = vi
      .spyOn(lemmyApi, "deleteCustomEmoji")
      .mockResolvedValue(success({}));
    const editOAuthProvider = vi
      .spyOn(lemmyApi, "editOAuthProvider")
      .mockResolvedValue(success({}));
    const deleteOAuthProvider = vi
      .spyOn(lemmyApi, "deleteOAuthProvider")
      .mockResolvedValue(success({}));
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/admin",
          component: AdminSettings,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                site: {
                  site_view: {
                    site: {
                      name: "Example",
                      icon: "https://example.test/icon.png",
                      banner: "https://example.test/banner.png",
                      summary: "A test instance",
                      sidebar: "",
                    },
                    local_site: {
                      registration_mode: "open",
                      default_theme: "browser",
                      default_post_listing_type: "local",
                      default_post_listing_mode: "list",
                      default_post_sort_type: "active",
                      default_comment_sort_type: "hot",
                      max_invites_per_user_allowed: 10,
                      default_items_per_page: 20,
                      default_post_upvotes: "all",
                      default_post_downvotes: "all",
                      default_comment_upvotes: "all",
                      default_comment_downvotes: "all",
                      image_mode: "none",
                      image_upload_timeout_seconds: 30,
                      image_max_thumbnail_size: 256,
                      image_max_avatar_size: 512,
                      image_max_banner_size: 1024,
                      image_max_upload_size: 10,
                      application_email_admins: false,
                      oauth_registration: true,
                      nsfw_content_disallowed: false,
                      email_notifications_disabled: false,
                      federation_signed_fetch: false,
                      image_allow_video_uploads: false,
                      image_upload_disabled: false,
                      federation_enabled: true,
                      private_instance: false,
                      community_creation_admin_only: false,
                      email_verification_required: false,
                      reports_email_admins: false,
                      default_post_time_range_seconds: 0,
                      legal_information: "Terms",
                      suggested_multi_community_id: undefined,
                      image_proxy_bypass_domains: "",
                      slur_filter_regex: "",
                    },
                    local_site_rate_limit: {
                      message_max_requests: 10,
                      message_interval_seconds: 60,
                      post_max_requests: 5,
                      post_interval_seconds: 600,
                      register_max_requests: 2,
                      register_interval_seconds: 3600,
                      image_max_requests: 4,
                      image_interval_seconds: 3600,
                      comment_max_requests: 6,
                      comment_interval_seconds: 600,
                      search_max_requests: 8,
                      search_interval_seconds: 600,
                      import_user_settings_max_requests: 3,
                      import_user_settings_interval_seconds: 600,
                      resend_verification_email_max_requests: 4,
                      resend_verification_email_interval_seconds: 300,
                    },
                  },
                  admin_oauth_providers: [
                    {
                      id: 20,
                      display_name: "Example ID",
                      issuer: "https://id.example",
                      authorization_endpoint: "https://id.example/auth",
                      token_endpoint: "https://id.example/token",
                      userinfo_endpoint: "https://id.example/user",
                      id_claim: "sub",
                      client_id: "client",
                      scopes: "openid email",
                      auto_verify_email: true,
                      account_linking_enabled: true,
                      enabled: true,
                      use_pkce: true,
                    },
                  ],
                },
                myUser: { local_user_view: { local_user: { admin: true } } },
                instances: {
                  items: [
                    {
                      instance: { id: 2, domain: "blocked.example" },
                      blocked: true,
                    },
                    {
                      instance: { id: 3, domain: "allowed.example" },
                      allowed: true,
                    },
                  ],
                },
                emojis: {
                  custom_emojis: [
                    {
                      custom_emoji: {
                        id: 12,
                        shortcode: "wave",
                        category: "greetings",
                        image_url: "https://example.test/wave.png",
                        alt_text: "Waving",
                      },
                      keywords: [{ custom_emoji_id: 12, keyword: "hello" }],
                    },
                  ],
                },
              },
            },
          },
        },
      ],
    });
    await router.push("/admin");
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(AdminSettings);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-uploader", Uploader);
    app.component("var-icon", Icon);
    app.component("var-option", Option);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-select", Select);
    app.component("var-space", Space);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    expect(host.querySelector("#site-settings")).not.toBeNull();
    expect(host.querySelector("#rate-limits")).not.toBeNull();
    expect(host.querySelector("#instance-policy")).not.toBeNull();
    expect(host.querySelector("#custom-emojis")).not.toBeNull();
    expect(host.querySelector("#oauth-providers")).not.toBeNull();
    expect(host.textContent).toContain("Verification emails per IP");
    const siteForm = host.querySelector<HTMLFormElement>("#site-settings form");
    const rateLimitForm =
      host.querySelector<HTMLFormElement>("#rate-limits form");
    siteForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(editSite).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Example" }),
      ),
    );
    const iconRemoveButton = host.querySelector(
      ".image-picker button",
    ) as HTMLButtonElement | null;
    expect(iconRemoveButton).not.toBeNull();
    iconRemoveButton?.click();
    siteForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(deleteSiteIcon).toHaveBeenCalledOnce());
    expect(deleteSiteBanner).not.toHaveBeenCalled();

    rateLimitForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(editSite).toHaveBeenCalledWith(
        expect.objectContaining({
          rate_limit_message_max_requests: 10,
          rate_limit_message_interval_seconds: 60,
          rate_limit_resend_verification_email_max_requests: 4,
          rate_limit_resend_verification_email_interval_seconds: 300,
        }),
      ),
    );
    const findButton = (label: string, index = 0) =>
      Array.from(host.querySelectorAll("button")).filter(button =>
        button.textContent?.includes(label),
      )[index];
    await vi.waitFor(() => expect(findButton("Unblock")?.disabled).toBe(false));
    findButton("Unblock")?.click();
    await vi.waitFor(() =>
      expect(blockInstance).toHaveBeenCalledWith(
        expect.objectContaining({ instance: "blocked.example", block: false }),
      ),
    );
    await vi.waitFor(() =>
      expect(findButton("Remove allow")?.disabled).toBe(false),
    );
    findButton("Remove allow")?.click();
    await vi.waitFor(() =>
      expect(allowInstance).toHaveBeenCalledWith(
        expect.objectContaining({ instance: "allowed.example", allow: false }),
      ),
    );
    await vi.waitFor(() => expect(findButton("Edit")?.disabled).toBe(false));
    findButton("Edit")?.click();
    const emojiForm = host.querySelector<HTMLFormElement>(
      "#custom-emojis form",
    );
    emojiForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(editEmoji).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 12,
          shortcode: "wave",
          keywords: ["hello"],
        }),
      ),
    );
    await vi.waitFor(() => expect(findButton("Delete")?.disabled).toBe(false));
    findButton("Delete")?.click();
    await vi.waitFor(() =>
      expect(deleteEmoji).toHaveBeenCalledWith({ id: 12 }),
    );
    await vi.waitFor(() => expect(findButton("Edit")?.disabled).toBe(false));
    findButton("Edit")?.click();
    const oauthForm = host.querySelector<HTMLFormElement>(
      "#oauth-providers form",
    );
    oauthForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(editOAuthProvider).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 20,
          display_name: "Example ID",
          client_secret: undefined,
        }),
      ),
    );
    await vi.waitFor(() => expect(findButton("Delete")?.disabled).toBe(false));
    findButton("Delete")?.click();
    await vi.waitFor(() =>
      expect(deleteOAuthProvider).toHaveBeenCalledWith({ id: 20 }),
    );
    editSite.mockResolvedValueOnce({
      state: "failed",
      err: new Error("Site settings were rejected"),
    } as never);
    siteForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Site settings were rejected",
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("does not render administrative controls for a non-admin account", async () => {
    vi.mocked(listAdminCommunities).mockClear();
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/admin",
          component: AdminSettings,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                site: {
                  site_view: {
                    site: {},
                    local_site: {},
                    local_site_rate_limit: {},
                  },
                  admin_oauth_providers: [],
                },
                myUser: { local_user_view: { local_user: { admin: false } } },
              },
            },
          },
        },
      ],
    });
    await router.push("/admin");
    const app = createApp(AdminSettings);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-uploader", Uploader);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Not an admin",
    );
    expect(host.querySelector("#site-settings")).toBeNull();
    expect(host.querySelector("#oauth-providers")).toBeNull();
    expect(host.querySelector("#admin-communities")).toBeNull();
    expect(listAdminCommunities).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("opens the users tab from the query string", async () => {
    vi.spyOn(lemmyApi, "adminListUsers").mockResolvedValue(
      success({ items: [] }),
    );
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/admin",
          component: AdminSettings,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                site: {
                  site_view: {
                    site: {},
                    local_site: {},
                    local_site_rate_limit: {},
                  },
                  admin_oauth_providers: [],
                  blocked_urls: [],
                  admins: [],
                },
                myUser: {
                  local_user_view: {
                    person: { id: 1 },
                    local_user: { admin: true },
                  },
                },
                instances: { items: [] },
                emojis: { custom_emojis: [] },
              },
            },
          },
        },
      ],
    });
    await router.push("/admin?tab=users");
    const app = createApp(AdminSettings);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-icon", Icon);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-select", Select);
    app.component("var-space", Space);
    app.component("var-uploader", Uploader);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(
      host
        .querySelector("#site-settings")
        ?.closest(".settings-tab-panel")
        ?.getAttribute("style"),
    ).toContain("display: none");
    expect(
      host
        .querySelector(".site-user-management")
        ?.closest(".settings-tab-panel")
        ?.getAttribute("style") ?? "",
    ).not.toContain("display: none");

    app.unmount();
    router.options.history.destroy();
  });

  it("opens the communities tab from the query string and requests the banned scope", async () => {
    vi.mocked(listAdminCommunities).mockResolvedValueOnce({
      items: [
        {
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
        },
      ],
    } as never);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/admin",
          component: AdminSettings,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                site: {
                  site_view: {
                    site: {},
                    local_site: {},
                    local_site_rate_limit: {},
                  },
                  admin_oauth_providers: [],
                  blocked_urls: [],
                  admins: [],
                },
                myUser: {
                  local_user_view: {
                    person: { id: 1 },
                    local_user: { admin: true },
                  },
                },
                instances: { items: [] },
                emojis: { custom_emojis: [] },
              },
            },
          },
        },
      ],
    });
    await router.push("/admin?tab=communities&view=banned");
    const app = createApp(AdminSettings);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-checkbox", Checkbox);
    app.component("var-icon", Icon);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-select", Select);
    app.component("var-space", Space);
    app.component("var-uploader", Uploader);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remote Community"),
    );
    expect(listAdminCommunities).toHaveBeenCalledWith({
      view: "banned",
      search_term: undefined,
      page_cursor: undefined,
      limit: 20,
    });
    expect(
      host
        .querySelector("#admin-communities")
        ?.closest(".settings-tab-panel")
        ?.getAttribute("style") ?? "",
    ).not.toContain("display: none");
    expect(host.querySelector('a[href="/c/remote"]')).toBeNull();

    app.unmount();
    router.options.history.destroy();
  });

  it("opens the security tab and saves the site IP policy", async () => {
    const editSite = vi
      .spyOn(lemmyApi, "editSite")
      .mockResolvedValue(success({}));
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/admin",
          component: AdminSettings,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                site: {
                  site_view: {
                    site: { name: "Example" },
                    local_site: {
                      ip_history_limit: 25,
                      admin_ip_allowlist_enabled: false,
                    },
                    local_site_rate_limit: {},
                  },
                  admin_oauth_providers: [],
                  blocked_urls: [],
                  admins: [],
                },
                myUser: {
                  local_user_view: {
                    person: { id: 1 },
                    local_user: { admin: true },
                  },
                },
                instances: { items: [] },
                emojis: { custom_emojis: [] },
              },
            },
          },
        },
      ],
    });
    await router.push("/admin?tab=security");
    const app = createApp(AdminSettings);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-checkbox", Checkbox);
    app.component("var-icon", Icon);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-select", Select);
    app.component("var-space", Space);
    app.component("var-uploader", Uploader);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector("#site-ip-policy")).not.toBeNull();
    expect(host.querySelector("#screened-ips")).not.toBeNull();
    expect(host.querySelector("#security-logs")).not.toBeNull();
    expect(
      host.querySelector<HTMLInputElement>("#site-ip-policy input")?.value,
    ).toBe("25");

    host
      .querySelector("#site-ip-policy form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(editSite).toHaveBeenCalledWith(
        expect.objectContaining({
          ip_history_limit: 25,
          admin_ip_allowlist_enabled: false,
        }),
      ),
    );

    editSite.mockResolvedValueOnce({
      state: "failed",
      err: new Error("Invalid IP history limit"),
    } as never);
    host
      .querySelector("#site-ip-policy form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(
        host.querySelector('#site-ip-policy [role="alert"]')?.textContent,
      ).toContain("Invalid IP history limit"),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
