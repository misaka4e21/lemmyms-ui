import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/installationAdminSession", async importOriginal => {
  const actual =
    await importOriginal<
      typeof import("../services/installationAdminSession")
    >();
  return {
    ...actual,
    loginInstallationAdminSession: vi.fn(),
  };
});

import InstallationLogin from "./InstallationLogin.vue";
import {
  buttonByText,
  cleanupApp,
  mountInstallationComponent,
  setNativeInput,
} from "../components/installation/test-helpers";
import { loginInstallationAdminSession } from "../services/installationAdminSession";
import type { InstallationAdminView } from "../services/installationAdmin";

const admin: InstallationAdminView = {
  id: 1,
  username: "operator",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: null,
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(loginInstallationAdminSession).mockReset();
  window.sessionStorage.clear();
});

describe("deployment sign-in page", () => {
  it("signs in with trimmed credentials, locks pending submission, and returns to the deployment panel", async () => {
    let resolveLogin!: (value: InstallationAdminView) => void;
    vi.mocked(loginInstallationAdminSession).mockReturnValue(
      new Promise(resolve => {
        resolveLogin = resolve;
      }),
    );
    const { app, host, router } = await mountInstallationComponent(
      InstallationLogin,
      {},
      "/installation/login?prev=%2Finstallation%3Ftab%3Daudit",
    );
    const inputs = host.querySelectorAll<HTMLInputElement>(
      ".form-stack input:not(.var-input__autocomplete)",
    );
    await setNativeInput(inputs[0], "  operator  ");
    await setNativeInput(inputs[1], "valid-password");
    const submit = buttonByText(host, "Login");
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(loginInstallationAdminSession).toHaveBeenCalledWith({
        username: "operator",
        password: "valid-password",
      }),
    );
    await vi.waitFor(() => expect(submit?.disabled).toBe(true));
    resolveLogin(admin);
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation?tab=audit",
      ),
    );
    cleanupApp(app, router);
  });

  it("shows a generic credential error and re-enables submission", async () => {
    vi.mocked(loginInstallationAdminSession).mockRejectedValue(
      new Error("incorrect_login"),
    );
    const { app, host, router } = await mountInstallationComponent(
      InstallationLogin,
      {},
      "/installation/login",
    );
    const inputs = host.querySelectorAll<HTMLInputElement>(
      ".form-stack input:not(.var-input__autocomplete)",
    );
    await setNativeInput(inputs[0], "operator");
    await setNativeInput(inputs[1], "wrong-password");
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Unable to sign in with those deployment administrator credentials.",
      ),
    );
    expect(host.textContent).not.toContain("incorrect_login");
    expect(host.textContent).not.toContain("wrong-password");
    expect(buttonByText(host, "Login")?.disabled).toBe(false);
    cleanupApp(app, router);
  });

  it("shows logout and password-change notices", async () => {
    let mounted = await mountInstallationComponent(
      InstallationLogin,
      {},
      "/installation/login?notice=logout",
    );
    expect(mounted.host.textContent).toContain(
      "You have signed out of deployment administration.",
    );
    cleanupApp(mounted.app, mounted.router);

    mounted = await mountInstallationComponent(
      InstallationLogin,
      {},
      "/installation/login?notice=password",
    );
    expect(mounted.host.textContent).toContain(
      "Password changed. Sign in again with your new password.",
    );
    cleanupApp(mounted.app, mounted.router);
  });
});
