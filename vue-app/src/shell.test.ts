import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _SelectComponent as Select,
  _OptionComponent as Option,
  _CheckboxComponent as Checkbox,
  _UploaderComponent as Uploader,
  _AppBarComponent as AppBar,
  _OverlayComponent as Overlay,
} from "@varlet/ui";

import App from "./App.vue";
import { createLocalization } from "./services/localization";
import { createAppRouter } from "./router";
import { lemmyApi } from "./services/api";
import { clearSession } from "./services/session";
import { clearUnreadCounts } from "./services/unread";

describe("responsive navigation shell", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    clearSession();
    clearUnreadCounts();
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
            admin: false,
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
      data: { notification_count: 3, community_invitation_count: 2 },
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
      expect(host.querySelector(".invitation-count")?.textContent).toBe("2"),
    );
    expect(host.querySelector(".invitation-button")).not.toBeNull();
    clearUnreadCounts();
    await vi.waitFor(() =>
      expect(host.querySelector(".invitation-count")).toBeNull(),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector('a[href="/notifications"]')?.textContent,
      ).toContain("通知"),
    );
    expect(
      host.querySelector('a[href="/community_invitations"]'),
    ).not.toBeNull();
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
    expect(dialog?.querySelector('a[href="/communities"]')).not.toBeNull();
    expect(dialog?.querySelector('a[href="/site"]')).not.toBeNull();
    expect(host.querySelector("button.account-link")?.textContent).toContain(
      "Login",
    );
    expect(host.querySelector(".invitation-button")).toBeNull();
    expect(host.querySelector(".main-content-frame")).not.toBeNull();
    expect(document.activeElement).toBe(dialog?.querySelector("a"));

    const links = dialog?.querySelectorAll<HTMLAnchorElement>("a");
    links?.[links.length - 1].focus();
    dialog?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
    );
    expect(document.activeElement).toBe(links?.[0]);

    dialog?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await nextTick();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(menu);

    app.unmount();
    router.options.history.destroy();
  });
});
