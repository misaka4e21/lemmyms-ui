import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/installationAdmin")>();
  return {
    ...actual,
    getInstallationSettings: vi.fn(),
    updateInstallationEmailSettings: vi.fn(),
  };
});

import InstallationSettingsPanel from "./InstallationSettingsPanel.vue";
import {
  buttonByText,
  cleanupApp,
  mountInstallationComponent,
  setNativeInput,
} from "./test-helpers";
import {
  getInstallationSettings,
  updateInstallationEmailSettings,
  type InstallationSettingsView,
  type InstallationSettingSource,
} from "../../services/installationAdmin";

function settingsFixture(
  source: InstallationSettingSource = "database",
): InstallationSettingsView {
  return {
    email: {
      smtp_connection_configured: source !== "unset",
      smtp_connection_source: source,
      smtp_from_address: source === "unset" ? null : "noreply@install.example",
      smtp_from_address_source: source,
    },
    site_email_overrides: [
      {
        local_site_id: 2,
        hostname: "override.example",
        smtp_connection_configured: true,
        smtp_from_address: "site@override.example",
      },
    ],
    startup: {
      bind: "0.0.0.0",
      port: 8536,
      tls_enabled: true,
      pictrs_configured: true,
      s3_configured: false,
      federation_worker_concurrency: 8,
      json_logging: true,
    },
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(getInstallationSettings).mockReset();
  vi.mocked(updateInstallationEmailSettings).mockReset();
  window.sessionStorage.clear();
});

describe("deployment settings panel", () => {
  it.each([
    ["site", "Site override"],
    ["database", "Database override"],
    ["config", "Configuration file"],
    ["unset", "Not configured"],
  ] as const)("renders the %s setting source", async (source, label) => {
    vi.mocked(getInstallationSettings).mockResolvedValue(
      settingsFixture(source),
    );
    const { app, host, router } = await mountInstallationComponent(
      InstallationSettingsPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Deployment settings"),
    );
    expect(host.textContent).toContain(label);
    cleanupApp(app, router);
  });

  it("shows email sources, overrides, startup settings, and no credentials", async () => {
    const settings = settingsFixture("config");
    settings.email = {
      ...settings.email,
      smtp_connection: "smtps://user:secret@smtp.example:465",
      smtp_connection_source: "database",
      smtp_from_address_source: "database",
      smtp_from_address: "noreply@database.example",
    } as never;
    vi.mocked(getInstallationSettings).mockResolvedValue(settings);
    const { app, host, router } = await mountInstallationComponent(
      InstallationSettingsPanel,
    );

    await vi.waitFor(() =>
      expect(host.textContent).toContain("override.example"),
    );
    expect(host.textContent).toContain("site@override.example");
    expect(host.textContent).toContain("noreply@database.example");
    expect(host.textContent).toContain("site@override.example");
    expect(host.textContent).toContain("Configured");
    expect(host.textContent).toContain("Database override");
    expect(host.textContent).toContain("0.0.0.0");
    expect(host.textContent).toContain("8536");
    expect(host.textContent).toContain("pict-rs");
    expect(host.textContent).toContain("Object storage");
    expect(host.textContent).toContain("8");
    expect(host.textContent).toContain("JSON logging");
    expect(host.textContent).not.toContain("smtps://user:secret");
    expect(host.textContent).not.toContain("secret-key");
    cleanupApp(app, router);
  });

  it("shows loading and error states for the initial settings request", async () => {
    let resolveSettings!: (value: InstallationSettingsView) => void;
    vi.mocked(getInstallationSettings).mockReturnValue(
      new Promise(resolve => {
        resolveSettings = resolve;
      }),
    );
    let mounted = await mountInstallationComponent(InstallationSettingsPanel);
    expect(mounted.host.textContent).toContain("Loading deployment settings");
    resolveSettings(settingsFixture("unset"));
    await vi.waitFor(() =>
      expect(mounted.host.textContent).toContain("Site email overrides"),
    );
    cleanupApp(mounted.app, mounted.router);

    vi.mocked(getInstallationSettings).mockRejectedValue(
      new Error("settings failed"),
    );
    mounted = await mountInstallationComponent(InstallationSettingsPanel);
    await vi.waitFor(() =>
      expect(
        mounted.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("settings failed"),
    );
    cleanupApp(mounted.app, mounted.router);
  });

  it("sets and clears each email field with partial bodies and refreshes the display", async () => {
    const initial = settingsFixture("database");
    vi.mocked(getInstallationSettings).mockResolvedValue(initial);
    vi.mocked(updateInstallationEmailSettings)
      .mockResolvedValueOnce({
        ...initial,
        email: {
          ...initial.email,
          smtp_connection_source: "database",
        },
      })
      .mockResolvedValueOnce({
        ...initial,
        email: {
          ...initial.email,
          smtp_from_address: "noreply@new.example",
        },
      })
      .mockResolvedValueOnce({
        ...initial,
        email: {
          ...initial.email,
          smtp_from_address: "noreply@config.example",
          smtp_from_address_source: "config",
        },
      })
      .mockResolvedValueOnce({
        ...initial,
        email: {
          ...initial.email,
          smtp_connection_configured: false,
          smtp_connection_source: "unset",
        },
      });
    const { app, host, router } = await mountInstallationComponent(
      InstallationSettingsPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("noreply@install.example"),
    );

    const connectionInput = host.querySelector<HTMLInputElement>(
      ".installation-email-connection-form input:not(.var-input__autocomplete)",
    );
    const secret = "smtps://user:super-secret@smtp.example:465";
    await setNativeInput(connectionInput, secret);
    host
      .querySelector(".installation-email-connection-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(updateInstallationEmailSettings).toHaveBeenNthCalledWith(1, {
        smtp_connection: secret,
      }),
    );
    await vi.waitFor(() => expect(connectionInput?.value).toBe(""));
    expect(host.textContent).not.toContain(secret);
    expect(window.sessionStorage.length).toBe(0);

    const senderInput = host.querySelector<HTMLInputElement>(
      ".installation-email-sender-form input:not(.var-input__autocomplete)",
    );
    expect(senderInput?.value).toBe("noreply@install.example");
    await setNativeInput(senderInput, "noreply@new.example");
    host
      .querySelector(".installation-email-sender-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(updateInstallationEmailSettings).toHaveBeenNthCalledWith(2, {
        smtp_from_address: "noreply@new.example",
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("noreply@new.example"),
    );

    buttonByText(host, "Clear database sender")?.click();
    await vi.waitFor(() =>
      expect(updateInstallationEmailSettings).toHaveBeenNthCalledWith(3, {
        smtp_from_address: null,
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Configuration file"),
    );
    expect(host.textContent).toContain("noreply@config.example");

    buttonByText(host, "Clear database connection")?.click();
    await vi.waitFor(() =>
      expect(updateInstallationEmailSettings).toHaveBeenNthCalledWith(4, {
        smtp_connection: null,
      }),
    );
    cleanupApp(app, router);
  });

  it("keeps displayed settings when an email update is rejected", async () => {
    const initial = settingsFixture("database");
    vi.mocked(getInstallationSettings).mockResolvedValue(initial);
    vi.mocked(updateInstallationEmailSettings).mockRejectedValue(
      new Error("invalid SMTP URL"),
    );
    const { app, host, router } = await mountInstallationComponent(
      InstallationSettingsPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("noreply@install.example"),
    );
    const connectionInput = host.querySelector<HTMLInputElement>(
      ".installation-email-connection-form input:not(.var-input__autocomplete)",
    );
    await setNativeInput(connectionInput, "invalid-secret-value");
    host
      .querySelector(".installation-email-connection-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "invalid SMTP URL",
      ),
    );
    expect(host.textContent).toContain("Database override");
    expect(host.textContent).toContain("noreply@install.example");
    expect(host.textContent).not.toContain("invalid-secret-value");
    cleanupApp(app, router);
  });
});
