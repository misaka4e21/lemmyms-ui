import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../components/installation/InstallationSitesPanel.vue", () => ({
  default: { template: '<section class="stub-sites">Sites panel</section>' },
}));
vi.mock("../components/installation/InstallationAdminsPanel.vue", () => ({
  default: { template: '<section class="stub-admins">Admins panel</section>' },
}));
vi.mock("../components/installation/InstallationSettingsPanel.vue", () => ({
  default: {
    template: '<section class="stub-settings">Settings panel</section>',
  },
}));
vi.mock("../components/installation/InstallationDenylistPanel.vue", () => ({
  default: {
    template: '<section class="stub-denylist">Denylist panel</section>',
  },
}));
vi.mock("../components/installation/InstallationMediaPanel.vue", () => ({
  default: { template: '<section class="stub-media">Media panel</section>' },
}));
vi.mock("../components/installation/InstallationAuditPanel.vue", () => ({
  default: { template: '<section class="stub-audit">Audit panel</section>' },
}));

vi.mock("../services/installationAdminSession", async importOriginal => {
  const actual =
    await importOriginal<
      typeof import("../services/installationAdminSession")
    >();
  const { computed } = await import("vue");
  return {
    ...actual,
    installationAdmin: computed(() => ({
      id: 1,
      username: "operator",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: null,
    })),
    logoutInstallationAdminSession: vi.fn(),
    changeInstallationAdminPasswordSession: vi.fn(),
  };
});

import InstallationAdmin from "./InstallationAdmin.vue";
import {
  buttonByText,
  cleanupApp,
  clickInstallationTab,
  mountInstallationComponent,
  setNativeInput,
} from "../components/installation/test-helpers";
import {
  changeInstallationAdminPasswordSession,
  logoutInstallationAdminSession,
} from "../services/installationAdminSession";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(logoutInstallationAdminSession).mockReset();
  vi.mocked(changeInstallationAdminPasswordSession).mockReset();
});

describe("deployment administration view", () => {
  it("loads the selected tab directly and falls back to Sites for unknown tabs", async () => {
    let mounted = await mountInstallationComponent(
      InstallationAdmin,
      {},
      "/installation?tab=settings",
    );
    expect(mounted.host.querySelector(".stub-settings")).not.toBeNull();
    expect(mounted.host.querySelector(".stub-sites")).toBeNull();
    expect(mounted.host.textContent).toContain("operator");
    expect(
      mounted.host.querySelector(
        ".installation-admin-page.page-shell.page-shell--wide",
      ),
    ).not.toBeNull();
    expect(
      mounted.host.querySelector(".installation-admin-header"),
    ).not.toBeNull();
    expect(
      mounted.host.querySelector(".installation-tab-content"),
    ).not.toBeNull();
    cleanupApp(mounted.app, mounted.router);

    mounted = await mountInstallationComponent(
      InstallationAdmin,
      {},
      "/installation?tab=unknown",
    );
    expect(mounted.host.querySelector(".stub-sites")).not.toBeNull();
    expect(mounted.host.querySelector(".stub-settings")).toBeNull();
    cleanupApp(mounted.app, mounted.router);
  });

  it("updates the tab query and restores sections through browser history", async () => {
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);
    expect(host.querySelector(".stub-sites")).not.toBeNull();

    await clickInstallationTab(host, "admins");
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation?tab=admins",
      ),
    );
    expect(host.querySelector(".stub-admins")).not.toBeNull();
    expect(host.querySelector(".stub-sites")).toBeNull();

    router.back();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe("/installation"),
    );
    expect(host.querySelector(".stub-sites")).not.toBeNull();

    router.forward();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation?tab=admins",
      ),
    );
    expect(host.querySelector(".stub-admins")).not.toBeNull();
    cleanupApp(app, router);
  });

  it("keeps the page on sign-out failure and returns to sign-in after success", async () => {
    vi.mocked(logoutInstallationAdminSession)
      .mockRejectedValueOnce(new Error("logout failed"))
      .mockResolvedValueOnce(undefined);
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);

    buttonByText(host, "Logout")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "logout failed",
      ),
    );
    expect(router.currentRoute.value.name).toBe("installation-admin");

    buttonByText(host, "Logout")?.click();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation/login?notice=logout",
      ),
    );
    cleanupApp(app, router);
  });

  it("opens, cancels, rejects, and completes the password-change dialog", async () => {
    vi.mocked(changeInstallationAdminPasswordSession)
      .mockRejectedValueOnce(new Error("incorrect_login"))
      .mockResolvedValueOnce(undefined);
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);

    buttonByText(host, "Change password")?.click();
    await vi.waitFor(() =>
      expect(
        document.querySelector(".installation-password-form"),
      ).not.toBeNull(),
    );
    const form = document.querySelector<HTMLFormElement>(
      ".installation-password-form",
    );
    await setNativeInput(
      form?.querySelectorAll<HTMLInputElement>(
        "input:not(.var-input__autocomplete)",
      )[0],
      "old-password",
    );
    buttonByText(document.body as HTMLElement, "Cancel")?.click();
    expect(changeInstallationAdminPasswordSession).not.toHaveBeenCalled();

    buttonByText(host, "Change password")?.click();
    await vi.waitFor(() =>
      expect(
        document.querySelector(".installation-password-form"),
      ).not.toBeNull(),
    );
    const activeForm = document.querySelector<HTMLFormElement>(
      ".installation-password-form",
    );
    const inputs = activeForm?.querySelectorAll<HTMLInputElement>(
      "input:not(.var-input__autocomplete)",
    );
    expect(inputs?.[0]?.value).toBe("");
    await setNativeInput(inputs?.[0], "old-password");
    await setNativeInput(inputs?.[1], "new-valid-password");
    await setNativeInput(inputs?.[2], "new-valid-password");
    activeForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(changeInstallationAdminPasswordSession).toHaveBeenCalledWith({
        current_password: "old-password",
        new_password: "new-valid-password",
        new_password_verify: "new-valid-password",
      }),
    );
    await vi.waitFor(() =>
      expect(
        document.querySelector('.installation-password-form [role="alert"]')
          ?.textContent,
      ).toContain("incorrect_login"),
    );
    expect(router.currentRoute.value.name).toBe("installation-admin");

    activeForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation/login?notice=password",
      ),
    );
    expect(document.body.textContent).not.toContain("new-valid-password");
    cleanupApp(app, router);
  });
});
