import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _DialogComponent as Dialog,
  _InputComponent as Input,
  _SelectComponent as Select,
  _OptionComponent as Option,
  _CheckboxComponent as Checkbox,
  _UploaderComponent as Uploader,
  _AppBarComponent as AppBar,
  _OverlayComponent as Overlay,
  _MenuComponent as Menu,
  _BadgeComponent as Badge,
  _IconComponent as Icon,
  _LoadingComponent as Loading,
  _ListComponent as List,
  _CellComponent as Cell,
  _AvatarComponent as Avatar,
  _SegmentedButtonsComponent as SegmentedButtons,
  _SpaceComponent as Space,
  _TabComponent as Tab,
  _TabsComponent as Tabs,
  _PopupComponent as Popup,
  _PaperComponent as Paper,
  _TooltipComponent as Tooltip,
} from "@varlet/ui";

import App from "./App.vue";
import { createLocalization } from "./services/localization";
import { createAppRouter } from "./router";
import { ApiError, lemmyApi } from "./services/api";
import { clearInstallationSession } from "./services/installationAdminSession";
import { clearSession } from "./services/session";
import { clearUnreadCounts } from "./services/unread";

describe("responsive navigation shell", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearSession();
    clearUnreadCounts();
    clearInstallationSession();
    window.sessionStorage.clear();
  });

  it("renders deployment sign-in without the site shell or site requests", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const getSite = vi.spyOn(lemmyApi, "getSite");
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser");
    const getUnreadCounts = vi.spyOn(lemmyApi, "getUnreadCounts");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "not_logged_in" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    clearInstallationSession();
    const localization = await createLocalization("en");
    const router = createAppRouter();
    await router.push("/installation/login");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.component("var-dialog", Dialog);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    await vi.waitFor(() =>
      expect(host.querySelector(".installation-login-page")).not.toBeNull(),
    );
    expect(host.querySelector(".app-shell")).toBeNull();
    expect(host.querySelector(".app-navigation")).toBeNull();
    expect(host.querySelector(".post-composer")).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/installation/me",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(getSite).not.toHaveBeenCalled();
    expect(getMyUser).not.toHaveBeenCalled();
    expect(getUnreadCounts).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("waits for the initial route before loading site shell data", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const getSite = vi.spyOn(lemmyApi, "getSite");
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser");
    const getUnreadCounts = vi.spyOn(lemmyApi, "getUnreadCounts");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "not_logged_in" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    clearInstallationSession();
    const localization = await createLocalization("en");
    const router = createAppRouter();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.component("var-dialog", Dialog);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    await router.push("/installation/login");
    await vi.waitFor(() =>
      expect(host.querySelector(".installation-login-page")).not.toBeNull(),
    );
    expect(getSite).not.toHaveBeenCalled();
    expect(getMyUser).not.toHaveBeenCalled();
    expect(getUnreadCounts).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("renders deployment administration without the social shell or site requests", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const admin = {
      id: 1,
      username: "operator",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: null,
    };
    const fetchMock = vi.fn().mockImplementation(async (input: string) => {
      if (input === "/api/v4/installation/me")
        return new Response(JSON.stringify(admin), { status: 200 });
      if (
        input === "/api/v4/installation/sites" ||
        input === "/api/v4/installation/removed-sites"
      )
        return new Response("[]", { status: 200 });
      throw new Error(`Unexpected request: ${input}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    const getSite = vi.spyOn(lemmyApi, "getSite");
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser");
    const getUnreadCounts = vi.spyOn(lemmyApi, "getUnreadCounts");
    clearInstallationSession();
    const localization = await createLocalization("en");
    const router = createAppRouter();
    await router.push("/installation");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.component("var-dialog", Dialog);
    app.component("var-checkbox", Checkbox);
    app.component("var-icon", Icon);
    app.component("var-list", List);
    app.component("var-loading", Loading);
    app.component("var-space", Space);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    await vi.waitFor(() =>
      expect(host.querySelector(".installation-admin-page")).not.toBeNull(),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("No local sites."),
    );
    expect(host.querySelector(".app-shell")).toBeNull();
    expect(host.querySelector(".app-navigation")).toBeNull();
    expect(host.querySelector(".post-composer")).toBeNull();
    const requestedUrls = fetchMock.mock.calls.map(call => String(call[0]));
    expect(requestedUrls).not.toContain("/api/v4/site");
    expect(requestedUrls.some(url => url.startsWith("/api/v4/account"))).toBe(
      false,
    );
    expect(getSite).not.toHaveBeenCalled();
    expect(getMyUser).not.toHaveBeenCalled();
    expect(getUnreadCounts).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("shows the authenticated profile and unread count from the backend session", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: {} } },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { name: "alice" },
          local_user: {
            admin: true,
            interface_language: "zh-TW",
            theme: "dark",
          },
          banned: false,
        },
        moderates: [],
      },
    } as never);
    vi.spyOn(lemmyApi, "getUnreadCounts").mockResolvedValue({
      state: "success",
      data: {
        notification_count: 3,
        community_invitation_count: 2,
        report_count: 4,
        registration_application_count: 5,
        pending_follow_count: 6,
      },
    } as never);
    const localization = await createLocalization("en");
    const router = createAppRouter();
    await router.push("/search");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.component("var-checkbox", Checkbox);
    app.component("var-uploader", Uploader);
    app.component("var-app-bar", AppBar);
    app.component("var-overlay", Overlay);
    app.component("var-menu", Menu);
    app.component("var-badge", Badge);
    app.component("var-icon", Icon);
    app.component("var-loading", Loading);
    app.component("var-list", List);
    app.component("var-cell", Cell);
    app.component("var-avatar", Avatar);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-popup", Popup);
    app.component("var-paper", Paper);
    app.component("var-tooltip", Tooltip);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    await vi.waitFor(() =>
      expect(host.querySelector('a[href="/u/alice"]')).not.toBeNull(),
    );
    await vi.waitFor(() =>
      expect(host.querySelector(".unread-count")?.textContent).toBe("3"),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector('a[href="/community_invitations"] .var-badge')
          ?.textContent,
      ).toBe("2"),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector('a[href="/reports"] .var-badge')?.textContent,
      ).toBe("4"),
    );
    expect(
      host.querySelector('a[href="/registration_applications"] .var-badge')
        ?.textContent,
    ).toBe("5");
    expect(
      host.querySelector('a[href="/pending_follows"] .var-badge')?.textContent,
    ).toBe("6");
    clearUnreadCounts();
    await vi.waitFor(() =>
      expect(
        host.querySelector('a[href="/community_invitations"] .var-badge'),
      ).toBeNull(),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector('a[href="/notifications"]')?.textContent,
      ).toContain("通知"),
    );
    expect(
      host.querySelector('a[href="/community_invitations"]'),
    ).not.toBeNull();
    const menu = host.querySelector<HTMLButtonElement>(".menu-button");
    expect(menu).not.toBeNull();
    menu?.click();
    await nextTick();
    expect(host.querySelector(".workspace--nav-collapsed")).not.toBeNull();
    expect(host.querySelector(".navigation-panel-collapsed")).not.toBeNull();
    menu?.click();
    await nextTick();
    expect(host.querySelector(".workspace--nav-collapsed")).toBeNull();
    expect(document.documentElement.dataset.theme).toBe("dark");
    app.unmount();
    router.options.history.destroy();
  });

  it("opens a mobile navigation dialog, traps focus, and restores focus on Escape", async () => {
    const listener = vi.fn();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener: listener,
        removeEventListener: listener,
      })),
    );
    const localization = await createLocalization("en");
    const router = createAppRouter();
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-checkbox", Checkbox);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.component("var-app-bar", AppBar);
    app.component("var-overlay", Overlay);
    app.component("var-menu", Menu);
    app.component("var-badge", Badge);
    app.component("var-icon", Icon);
    app.component("var-loading", Loading);
    app.component("var-list", List);
    app.component("var-cell", Cell);
    app.component("var-avatar", Avatar);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-popup", Popup);
    app.component("var-paper", Paper);
    app.component("var-tooltip", Tooltip);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    await nextTick();
    expect(host.querySelector(".main-content-frame")).not.toBeNull();

    const menu = host.querySelector<HTMLButtonElement>(".menu-button");
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    menu?.click();
    await nextTick();
    await nextTick();
    const dialog = host.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.querySelector(".drawer-toggle")).not.toBeNull();
    expect(dialog?.querySelector(".drawer-account")).not.toBeNull();
    expect(dialog?.querySelector('a[href="/communities"]')).not.toBeNull();
    expect(dialog?.querySelector('a[href="/site"]')).not.toBeNull();
    expect(host.querySelector("button.login-button")?.textContent).toContain(
      "Login",
    );
    expect(host.querySelector(".invitation-button")).toBeNull();
    expect(host.querySelector(".main-content-frame")).not.toBeNull();
    expect(document.activeElement).toBe(
      dialog?.querySelector(".drawer-toggle"),
    );

    const focusable = dialog?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusable?.[focusable.length - 1].focus();
    dialog?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
    );
    expect(document.activeElement).toBe(focusable?.[0]);

    dialog?.querySelector<HTMLButtonElement>(".drawer-toggle")?.click();
    await nextTick();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(menu);

    menu?.click();
    await nextTick();
    await nextTick();
    const reopened = host.querySelector<HTMLElement>('[role="dialog"]');
    reopened?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await nextTick();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(menu);

    app.unmount();
    router.options.history.destroy();
  });

  it("revalidates the account when the tab regains focus and switches accounts", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { site: { name: "Example" }, local_site: {} } },
    } as never);
    const getMyUser = vi
      .spyOn(lemmyApi, "getMyUser")
      .mockResolvedValueOnce({
        state: "success",
        data: {
          local_user_view: {
            person: { name: "alice" },
            local_user: { interface_language: "en", theme: "light" },
          },
          moderates: [],
        },
      } as never)
      .mockResolvedValue({
        state: "success",
        data: {
          local_user_view: {
            person: { name: "bob" },
            local_user: { interface_language: "en", theme: "light" },
          },
          moderates: [],
        },
      } as never);
    vi.spyOn(lemmyApi, "getUnreadCounts")
      .mockResolvedValueOnce({
        state: "success",
        data: { notification_count: 1 },
      } as never)
      .mockResolvedValue({
        state: "success",
        data: { notification_count: 2 },
      } as never);

    const localization = await createLocalization("en");
    const router = createAppRouter();
    await router.push("/search");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.component("var-checkbox", Checkbox);
    app.component("var-uploader", Uploader);
    app.component("var-app-bar", AppBar);
    app.component("var-overlay", Overlay);
    app.component("var-menu", Menu);
    app.component("var-badge", Badge);
    app.component("var-icon", Icon);
    app.component("var-loading", Loading);
    app.component("var-list", List);
    app.component("var-cell", Cell);
    app.component("var-avatar", Avatar);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-popup", Popup);
    app.component("var-paper", Paper);
    app.component("var-tooltip", Tooltip);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    await vi.waitFor(() =>
      expect(host.querySelector('a[href="/u/alice"]')).not.toBeNull(),
    );
    await vi.waitFor(() =>
      expect(host.querySelector(".unread-count")?.textContent).toBe("1"),
    );

    window.dispatchEvent(new Event("focus"));

    await vi.waitFor(() =>
      expect(host.querySelector('a[href="/u/bob"]')).not.toBeNull(),
    );
    await vi.waitFor(() =>
      expect(host.querySelector(".unread-count")?.textContent).toBe("2"),
    );

    getMyUser.mockResolvedValue({
      state: "failed",
      err: new ApiError("not_logged_in", 401),
    } as never);
    const pageShow = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(pageShow, "persisted", { value: true });
    window.dispatchEvent(pageShow);

    await vi.waitFor(() =>
      expect(host.querySelector("button.login-button")).not.toBeNull(),
    );
    expect(host.querySelector(".unread-count")).toBeNull();

    app.unmount();
    router.options.history.destroy();
  });

  it("returns to the current route after signing in from the shell", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "not_logged_in" }), {
          status: 401,
        }),
      ),
    );
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
      err: new ApiError("not_logged_in", 401),
    } as never);
    const list = vi
      .spyOn(lemmyApi, "listCommunities")
      .mockResolvedValue({ state: "success", data: { items: [] } } as never);
    const localization = await createLocalization("en");
    const router = createAppRouter();
    await router.push("/communities?listingType=subscribed");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.component("var-checkbox", Checkbox);
    app.component("var-uploader", Uploader);
    app.component("var-app-bar", AppBar);
    app.component("var-overlay", Overlay);
    app.component("var-menu", Menu);
    app.component("var-badge", Badge);
    app.component("var-icon", Icon);
    app.component("var-loading", Loading);
    app.component("var-list", List);
    app.component("var-cell", Cell);
    app.component("var-avatar", Avatar);
    app.component("var-segmented-buttons", SegmentedButtons);
    app.component("var-popup", Popup);
    app.component("var-paper", Paper);
    app.component("var-tooltip", Tooltip);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    await vi.waitFor(() =>
      expect(host.querySelector("button.login-button")).not.toBeNull(),
    );
    host.querySelector<HTMLButtonElement>("button.login-button")?.click();

    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe("login"),
    );
    expect(router.currentRoute.value.query.prev).toBe(
      "/communities?listingType=subscribed",
    );
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ type_: "subscribed" }),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
