import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory } from "vue-router";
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
  LoadingBar,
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
import { createAppRouter, currentRouteState, routeRecords } from "./router";
import { ApiError, lemmyApi } from "./services/api";
import { clearInstallationSession } from "./services/installationAdminSession";
import { clearSession } from "./services/session";
import { clearUnreadCounts } from "./services/unread";

function registerShellComponents(app: ReturnType<typeof createApp>) {
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-dialog", Dialog);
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
  app.component("var-space", Space);
  app.component("var-tab", Tab);
  app.component("var-tabs", Tabs);
  app.component("var-popup", Popup);
  app.component("var-paper", Paper);
  app.component("var-tooltip", Tooltip);
}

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
    const getSite = vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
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
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "not_logged_in" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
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
    const getSite = vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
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
    expect(getSite).toHaveBeenCalledTimes(2);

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

  it("loads shared site and account data once for a home navigation", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    const getSite = vi.spyOn(lemmyApi, "getSite").mockResolvedValue({
      state: "success",
      data: {
        site_view: {
          site: { name: "Example" },
          local_site: { site_setup: true },
        },
        admins: [],
      },
    } as never);
    const getMyUser = vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { id: 1, name: "alice" },
          local_user: { id: 1 },
        },
        moderates: [],
      },
    } as never);
    vi.spyOn(lemmyApi, "getPosts").mockResolvedValue({
      state: "success",
      data: { items: [] },
    } as never);
    const getUnreadCounts = vi
      .spyOn(lemmyApi, "getUnreadCounts")
      .mockResolvedValue({
        state: "success",
        data: {},
      } as never);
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

    await vi.waitFor(() => expect(getUnreadCounts).toHaveBeenCalled());
    expect(getSite).toHaveBeenCalledOnce();
    expect(getMyUser).toHaveBeenCalledOnce();

    app.unmount();
    router.options.history.destroy();
  });

  it("shows startup loading until the initial route resolves", async () => {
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
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
      err: new ApiError("not_logged_in", 401),
    } as never);
    const legalRoute = routeRecords.find(route => route.name === "legal");
    if (!legalRoute) throw new Error("Legal route is missing");
    const originalMeta = legalRoute.meta;
    let resolveLoad!: (value: unknown) => void;
    legalRoute.meta = {
      ...originalMeta,
      load: () => new Promise(resolve => (resolveLoad = resolve)),
    };
    window.history.replaceState({}, "", "/legal");
    const localization = await createLocalization("en");
    const router = createAppRouter();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    registerShellComponents(app);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    try {
      await vi.waitFor(() =>
        expect(host.querySelector(".boot-loading")).not.toBeNull(),
      );
      expect(host.querySelector(".boot-loading")?.getAttribute("role")).toBe(
        "status",
      );
      expect(host.textContent).toContain("Loading");

      await vi.waitFor(() => expect(resolveLoad).toBeTypeOf("function"));
      resolveLoad({
        site_view: {
          site: { name: "Example" },
          local_site: { site_setup: true, legal_information: "Terms" },
        },
      });
      await router.isReady();
      await vi.waitFor(() => {
        expect(host.querySelector(".boot-loading")).toBeNull();
        expect(host.querySelector(".app-shell")).not.toBeNull();
      });
    } finally {
      legalRoute.meta = originalMeta;
      app.unmount();
      router.options.history.destroy();
      window.history.replaceState({}, "", "/");
    }
  });

  it("shows the route error after the initial load fails", async () => {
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
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
      err: new ApiError("not_logged_in", 401),
    } as never);
    const legalRoute = routeRecords.find(route => route.name === "legal");
    if (!legalRoute) throw new Error("Legal route is missing");
    const originalMeta = legalRoute.meta;
    let rejectLoad!: (reason: Error) => void;
    legalRoute.meta = {
      ...originalMeta,
      load: () => new Promise((_resolve, reject) => (rejectLoad = reject)),
    };
    window.history.replaceState({}, "", "/legal");
    const localization = await createLocalization("en");
    const router = createAppRouter();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    registerShellComponents(app);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    try {
      await vi.waitFor(() =>
        expect(host.querySelector(".boot-loading")).not.toBeNull(),
      );
      await vi.waitFor(() => expect(rejectLoad).toBeTypeOf("function"));
      rejectLoad(new Error("Legal route unavailable."));
      await router.isReady();
      await vi.waitFor(() => {
        expect(host.querySelector(".boot-loading")).toBeNull();
        expect(host.querySelector(".error-banner")).not.toBeNull();
        expect(host.textContent).toContain("Legal route unavailable.");
      });
    } finally {
      legalRoute.meta = originalMeta;
      app.unmount();
      router.options.history.destroy();
      window.history.replaceState({}, "", "/");
    }
  });

  it("shows a visible loading status while client navigation is pending", async () => {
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
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
      err: new ApiError("not_logged_in", 401),
    } as never);
    const legalRoute = routeRecords.find(route => route.name === "legal");
    if (!legalRoute) throw new Error("Legal route is missing");
    const originalMeta = legalRoute.meta;
    let calls = 0;
    let resolveSecond!: (value: unknown) => void;
    legalRoute.meta = {
      ...originalMeta,
      load: () => {
        calls += 1;
        if (calls === 1) {
          return Promise.resolve({
            site_view: {
              site: { name: "Example" },
              local_site: { site_setup: true, legal_information: "Terms" },
            },
          });
        }
        return new Promise(resolve => (resolveSecond = resolve));
      },
    };
    window.history.replaceState({}, "", "/legal");
    const localization = await createLocalization("en");
    const router = createAppRouter();
    const startLoadingBar = vi.spyOn(LoadingBar, "start");
    const finishLoadingBar = vi.spyOn(LoadingBar, "finish");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    registerShellComponents(app);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    try {
      await router.isReady();
      await vi.waitFor(() =>
        expect(host.querySelector(".boot-loading")).toBeNull(),
      );

      const navigation = router.push("/legal?from=nav");
      await vi.waitFor(() => {
        expect(host.querySelector(".navigation-loading-status")).not.toBeNull();
        expect(host.querySelector("main")?.getAttribute("aria-busy")).toBe(
          "true",
        );
      });
      expect(startLoadingBar).toHaveBeenCalled();
      expect(
        host.querySelector(".navigation-loading-status")?.textContent,
      ).toContain("Loading");

      await vi.waitFor(() => expect(resolveSecond).toBeTypeOf("function"));
      resolveSecond({
        site_view: {
          site: { name: "Example" },
          local_site: { site_setup: true, legal_information: "Updated terms" },
        },
      });
      await navigation;
      await vi.waitFor(() => {
        expect(host.querySelector(".navigation-loading-status")).toBeNull();
        expect(host.querySelector("main")?.getAttribute("aria-busy")).toBe(
          "false",
        );
      });
      expect(finishLoadingBar).toHaveBeenCalled();
    } finally {
      legalRoute.meta = originalMeta;
      app.unmount();
      router.options.history.destroy();
      window.history.replaceState({}, "", "/");
    }
  });

  it("keeps routed content visible for cursor errors and shows full-page route errors", async () => {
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
      data: { site_view: { local_site: { site_setup: true } }, admins: [] },
    } as never);
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "failed",
      err: new ApiError("not_logged_in", 401),
    } as never);
    const homeRoute = routeRecords.find(route => route.name === "home");
    if (!homeRoute) throw new Error("Home route is missing");
    const originalMeta = homeRoute.meta;
    const originalComponent = homeRoute.component;
    homeRoute.meta = {
      ...originalMeta,
      load: async () => ({ posts: { items: [], next_page: "next" } }),
    };
    homeRoute.component = { template: '<div class="test-home">Home</div>' };
    const localization = await createLocalization("en");
    const router = createAppRouter(createMemoryHistory());
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(App);
    registerShellComponents(app);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    try {
      await vi.waitFor(() =>
        expect(host.querySelector(".test-home")).not.toBeNull(),
      );
      currentRouteState.value = {
        ...currentRouteState.value!,
        fullPath: router.currentRoute.value.fullPath,
        cursorError: { message: "Next page failed", cursor: "next" },
      };
      await nextTick();
      expect(host.querySelector(".test-home")).not.toBeNull();
      expect(host.querySelector(".error-banner")).toBeNull();

      currentRouteState.value = {
        ...currentRouteState.value,
        loadError: "Initial failure",
      };
      await nextTick();
      expect(host.querySelector(".error-banner")).not.toBeNull();
      expect(host.querySelector(".test-home")).toBeNull();
    } finally {
      homeRoute.meta = originalMeta;
      homeRoute.component = originalComponent;
      app.unmount();
      router.options.history.destroy();
    }
  });
});
