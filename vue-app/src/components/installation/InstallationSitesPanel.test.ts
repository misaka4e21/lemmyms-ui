import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/confirmation", () => ({
  confirmWithVarlet: vi.fn(),
}));

vi.mock("../../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/installationAdmin")>();
  return {
    ...actual,
    listInstallationSites: vi.fn(),
    listRemovedInstallationSites: vi.fn(),
    getInstallationSite: vi.fn(),
    createInstallationSite: vi.fn(),
    enableInstallationSite: vi.fn(),
    disableInstallationSite: vi.fn(),
    changeInstallationSiteHostname: vi.fn(),
    updateInstallationSiteEmail: vi.fn(),
    removeInstallationSite: vi.fn(),
  };
});

import InstallationSitesPanel from "./InstallationSitesPanel.vue";
import {
  buttonByText,
  buttonsByText,
  cleanupApp,
  mountInstallationComponent,
  setNativeInput,
} from "./test-helpers";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  changeInstallationSiteHostname,
  createInstallationSite,
  disableInstallationSite,
  enableInstallationSite,
  getInstallationSite,
  listInstallationSites,
  listRemovedInstallationSites,
  removeInstallationSite,
  updateInstallationSiteEmail,
  type InstallationSiteView,
} from "../../services/installationAdmin";

function site(
  overrides: Partial<InstallationSiteView> = {},
): InstallationSiteView {
  return {
    id: 1,
    site_id: 11,
    instance_id: 21,
    hostname: "active.example",
    site_name: "Active site",
    status: "active",
    published_at: "2026-01-01T00:00:00Z",
    updated_at: null,
    federation_enabled: true,
    registration_mode: "open",
    local_users: 10,
    local_posts: 20,
    local_comments: 30,
    local_communities: 4,
    smtp_configured: true,
    smtp_from_address: "noreply@active.example",
    ...overrides,
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.mocked(confirmWithVarlet).mockReset();
  vi.mocked(listInstallationSites).mockReset();
  vi.mocked(listRemovedInstallationSites).mockReset();
  vi.mocked(getInstallationSite).mockReset();
  vi.mocked(createInstallationSite).mockReset();
  vi.mocked(enableInstallationSite).mockReset();
  vi.mocked(disableInstallationSite).mockReset();
  vi.mocked(changeInstallationSiteHostname).mockReset();
  vi.mocked(updateInstallationSiteEmail).mockReset();
  vi.mocked(removeInstallationSite).mockReset();
});

describe("deployment sites panel", () => {
  it("loads populated, disabled, detail, and removed-site views without credentials", async () => {
    const active = site({
      smtp_connection: "smtps://user:secret@smtp.example:465",
    } as Partial<InstallationSiteView>);
    const disabled = site({
      id: 2,
      hostname: "disabled.example",
      site_name: "Disabled site",
      status: "disabled",
      federation_enabled: false,
      registration_mode: "closed",
      smtp_configured: false,
      smtp_from_address: null,
      local_users: 1,
    });
    vi.mocked(listInstallationSites).mockResolvedValue([active, disabled]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([
      { hostname: "removed.example", removed_at: "2026-02-01T00:00:00Z" },
    ]);
    vi.mocked(getInstallationSite).mockResolvedValue(disabled);
    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );

    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );
    expect(host.textContent).toContain("disabled.example");
    expect(host.textContent).toContain("removed.example");
    expect(host.textContent).toContain("Users: 10");
    expect(host.textContent).toContain("Federation disabled");
    expect(host.textContent).toContain("SMTP configured");
    expect(host.textContent).not.toContain("smtps://user:secret");
    expect(host.querySelector('[data-site-id="2"]')?.textContent).toContain(
      "Disabled",
    );

    buttonsByText(host, "Details")[1]?.click();
    await vi.waitFor(() => expect(getInstallationSite).toHaveBeenCalledWith(2));
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-detail")?.textContent,
      ).toContain("Site details"),
    );
    expect(
      host.querySelector(".installation-site-detail")?.textContent,
    ).toContain("disabled.example");

    cleanupApp(app, router);
  });

  it("shows loading, empty, and backend error states", async () => {
    let resolveSites!: (value: InstallationSiteView[]) => void;
    vi.mocked(listInstallationSites).mockReturnValue(
      new Promise(resolve => {
        resolveSites = resolve;
      }),
    );
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    let mounted = await mountInstallationComponent(InstallationSitesPanel);

    expect(mounted.host.textContent).toContain("Loading sites");
    resolveSites([]);
    await vi.waitFor(() =>
      expect(mounted.host.textContent).toContain("No local sites."),
    );
    expect(mounted.host.textContent).toContain("No removed hostnames.");
    cleanupApp(mounted.app, mounted.router);

    vi.mocked(listInstallationSites).mockRejectedValue(
      new Error("site service unavailable"),
    );
    mounted = await mountInstallationComponent(InstallationSitesPanel);
    await vi.waitFor(() =>
      expect(
        mounted.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("site service unavailable"),
    );
    expect(
      mounted.host
        .querySelector('[role="alert"]')
        ?.classList.contains("installation-error"),
    ).toBe(true);
    expect(mounted.host.textContent).not.toContain("No local sites.");
    cleanupApp(mounted.app, mounted.router);
  });

  it("creates a site with optional fields, locks pending submission, and surfaces conflicts", async () => {
    const active = site();
    const created = site({
      id: 3,
      hostname: "new.example",
      site_name: "New site",
    });
    vi.mocked(listInstallationSites)
      .mockResolvedValueOnce([active])
      .mockResolvedValue([active, created]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    let resolveCreate!: (value: InstallationSiteView) => void;
    vi.mocked(createInstallationSite).mockReturnValue(
      new Promise(resolve => {
        resolveCreate = resolve;
      }),
    );
    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );

    const inputs = host.querySelectorAll<HTMLInputElement>(
      ".installation-site-create-form input:not(.var-input__autocomplete)",
    );
    await setNativeInput(inputs[0], "new.example");
    await setNativeInput(inputs[1], "New site");
    await setNativeInput(inputs[2], "newadmin");
    await setNativeInput(inputs[3], "valid-password");
    await setNativeInput(inputs[4], "admin@new.example");
    await setNativeInput(inputs[5], "smtps://user:pass@smtp.example:465");
    await setNativeInput(inputs[6], "noreply@new.example");
    const createButton = buttonByText(host, "Create site");
    expect(createButton?.disabled).toBe(false);
    host
      .querySelector(".installation-site-create-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(createButton?.disabled).toBe(true));
    expect(createInstallationSite).toHaveBeenCalledWith({
      hostname: "new.example",
      site_name: "New site",
      admin_username: "newadmin",
      admin_password: "valid-password",
      admin_email: "admin@new.example",
      smtp_connection: "smtps://user:pass@smtp.example:465",
      smtp_from_address: "noreply@new.example",
    });
    resolveCreate(created);
    await vi.waitFor(() => expect(host.textContent).toContain("new.example"));
    expect(host.querySelector(".installation-success")).not.toBeNull();
    expect(host.textContent).not.toContain("valid-password");
    expect(
      host.querySelectorAll<HTMLInputElement>(
        ".installation-site-create-form input:not(.var-input__autocomplete)",
      )[3]?.value,
    ).toBe("");
    cleanupApp(app, router);

    vi.mocked(listInstallationSites).mockResolvedValue([active]);
    vi.mocked(createInstallationSite).mockRejectedValue(
      new Error("hostname_taken"),
    );
    const second = await mountInstallationComponent(InstallationSitesPanel);
    await vi.waitFor(() =>
      expect(second.host.textContent).toContain("active.example"),
    );
    const secondInputs = second.host.querySelectorAll<HTMLInputElement>(
      ".installation-site-create-form input:not(.var-input__autocomplete)",
    );
    await setNativeInput(secondInputs[0], "taken.example");
    await setNativeInput(secondInputs[1], "Taken");
    await setNativeInput(secondInputs[2], "admin");
    await setNativeInput(secondInputs[3], "do-not-render-password");
    second.host
      .querySelector(".installation-site-create-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(
        second.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("hostname_taken"),
    );
    expect(second.host.textContent).not.toContain("do-not-render-password");
    expect(second.host.textContent).not.toContain("taken.example");
    cleanupApp(second.app, second.router);
  });

  it("confirms disable, enables a disabled site, and keeps prior state on failure", async () => {
    const active = site();
    const disabled = site({
      id: 2,
      hostname: "disabled.example",
      status: "disabled",
    });
    vi.mocked(listInstallationSites).mockResolvedValue([active, disabled]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    vi.mocked(disableInstallationSite)
      .mockResolvedValueOnce({
        ...active,
        status: "disabled",
      })
      .mockRejectedValueOnce(new Error("cannot disable"));
    vi.mocked(enableInstallationSite).mockResolvedValue({
      ...disabled,
      status: "active",
    });
    vi.mocked(confirmWithVarlet)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );

    buttonByText(host, "Disable")?.click();
    await vi.waitFor(() => expect(confirmWithVarlet).toHaveBeenCalledOnce());
    expect(disableInstallationSite).not.toHaveBeenCalled();

    buttonByText(host, "Disable")?.click();
    await vi.waitFor(() =>
      expect(disableInstallationSite).toHaveBeenCalledWith(1),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[data-site-id="1"]')?.textContent).toContain(
        "Disabled",
      ),
    );

    const secondRow = host.querySelector<HTMLElement>('[data-site-id="2"]');
    buttonsByText(secondRow as HTMLElement, "Enable")[0]?.click();
    await vi.waitFor(() =>
      expect(enableInstallationSite).toHaveBeenCalledWith(2),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[data-site-id="2"]')?.textContent).toContain(
        "Active",
      ),
    );

    buttonsByText(secondRow as HTMLElement, "Disable")[0]?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "cannot disable",
      ),
    );
    expect(secondRow?.textContent).toContain("Active");
    cleanupApp(app, router);
  });

  it("updates a hostname, removes a site, refreshes tombstones, and preserves state on errors", async () => {
    const active = site();
    const renamed = site({ hostname: "renamed.example" });
    vi.mocked(listInstallationSites)
      .mockResolvedValueOnce([active])
      .mockResolvedValue([]);
    vi.mocked(listRemovedInstallationSites)
      .mockResolvedValueOnce([])
      .mockResolvedValue([
        { hostname: "renamed.example", removed_at: "2026-03-01T00:00:00Z" },
      ]);
    vi.mocked(getInstallationSite).mockResolvedValue(active);
    vi.mocked(changeInstallationSiteHostname)
      .mockResolvedValueOnce(renamed)
      .mockRejectedValueOnce(new Error("hostname has local content"));
    vi.mocked(removeInstallationSite).mockResolvedValue({ success: true });
    vi.mocked(confirmWithVarlet)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );
    buttonByText(host, "Details")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector(".installation-hostname-form")).not.toBeNull(),
    );

    const hostnameInput = host.querySelector<HTMLInputElement>(
      ".installation-hostname-form input",
    );
    await setNativeInput(hostnameInput, "renamed.example");
    host
      .querySelector(".installation-hostname-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(changeInstallationSiteHostname).toHaveBeenCalledWith(1, {
        hostname: "renamed.example",
      }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[data-site-id="1"]')?.textContent).toContain(
        "renamed.example",
      ),
    );

    await setNativeInput(hostnameInput, "rejected.example");
    host
      .querySelector(".installation-hostname-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "hostname has local content",
      ),
    );
    expect(
      host.querySelector(".installation-site-detail")?.textContent,
    ).toContain("renamed.example");
    expect(
      host.querySelector(".installation-site-detail")?.textContent,
    ).not.toContain("rejected.example");

    buttonByText(host, "Remove site")?.click();
    await vi.waitFor(() => expect(confirmWithVarlet).toHaveBeenCalledOnce());
    expect(removeInstallationSite).not.toHaveBeenCalled();
    buttonByText(host, "Remove site")?.click();
    await vi.waitFor(() =>
      expect(removeInstallationSite).toHaveBeenCalledWith(1),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("No local sites."),
    );
    expect(
      host.querySelector(".installation-removed-sites")?.textContent,
    ).toContain("renamed.example");
    expect(buttonByText(host, "Restore")).toBeUndefined();
    cleanupApp(app, router);
  });

  it("keeps a site listed when removal fails", async () => {
    const active = site();
    vi.mocked(listInstallationSites).mockResolvedValue([active]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    vi.mocked(getInstallationSite).mockResolvedValue(active);
    vi.mocked(removeInstallationSite).mockRejectedValue(
      new Error("removal failed"),
    );
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );
    buttonByText(host, "Details")?.click();
    await vi.waitFor(() =>
      expect(buttonByText(host, "Remove site")).not.toBeUndefined(),
    );

    buttonByText(host, "Remove site")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "removal failed",
      ),
    );
    expect(host.querySelector('[data-site-id="1"]')?.textContent).toContain(
      "active.example",
    );
    expect(
      host.querySelector(".installation-removed-sites")?.textContent,
    ).toContain("No removed hostnames.");
    cleanupApp(app, router);
  });

  it("sets and clears site SMTP connection and sender with partial requests", async () => {
    const initial = site({
      smtp_configured: false,
      smtp_from_address: null,
    });
    const connectionSet = site({
      smtp_configured: true,
      smtp_from_address: null,
    });
    const senderSet = site({
      smtp_configured: true,
      smtp_from_address: "noreply@site.example",
    });
    const senderCleared = site({
      smtp_configured: true,
      smtp_from_address: null,
    });
    const connectionCleared = site({
      smtp_configured: false,
      smtp_from_address: null,
    });
    vi.mocked(listInstallationSites).mockResolvedValue([initial]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    vi.mocked(getInstallationSite).mockResolvedValue(initial);
    vi.mocked(updateInstallationSiteEmail)
      .mockResolvedValueOnce(connectionSet)
      .mockResolvedValueOnce(senderSet)
      .mockResolvedValueOnce(senderCleared)
      .mockResolvedValueOnce(connectionCleared);

    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );
    buttonByText(host, "Details")?.click();
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-smtp-connection-form"),
      ).not.toBeNull(),
    );
    expect(host.textContent).toContain(
      "This site inherits the installation SMTP sender.",
    );
    expect(host.textContent).toContain("SMTP not configured");

    const connectionInput = host.querySelector<HTMLInputElement>(
      ".installation-site-smtp-connection-form input:not(.var-input__autocomplete)",
    );
    const senderInput = host.querySelector<HTMLInputElement>(
      ".installation-site-smtp-sender-form input:not(.var-input__autocomplete)",
    );
    expect(connectionInput?.type).toBe("password");
    expect(connectionInput?.value).toBe("");
    expect(senderInput?.value).toBe("");
    expect(buttonByText(host, "Set connection")?.disabled).toBe(true);
    expect(buttonByText(host, "Clear site connection")?.disabled).toBe(true);
    expect(buttonByText(host, "Save sender")?.disabled).toBe(true);
    expect(buttonByText(host, "Clear site sender")?.disabled).toBe(true);

    const secret = "smtps://user:super-secret@smtp.example:465";
    await setNativeInput(connectionInput, secret);
    expect(buttonByText(host, "Set connection")?.disabled).toBe(false);
    host
      .querySelector(".installation-site-smtp-connection-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(updateInstallationSiteEmail).toHaveBeenNthCalledWith(1, 1, {
        smtp_connection: secret,
      }),
    );
    await vi.waitFor(() => expect(connectionInput?.value).toBe(""));
    expect(host.textContent).not.toContain(secret);
    expect(host.querySelector("[data-site-id='1']")?.textContent).toContain(
      "SMTP configured",
    );
    expect(buttonByText(host, "Clear site connection")?.disabled).toBe(false);
    expect(window.sessionStorage.length).toBe(0);
    expect(window.localStorage.length).toBe(0);

    await setNativeInput(senderInput, "noreply@site.example");
    expect(buttonByText(host, "Save sender")?.disabled).toBe(false);
    host
      .querySelector(".installation-site-smtp-sender-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(updateInstallationSiteEmail).toHaveBeenNthCalledWith(2, 1, {
        smtp_from_address: "noreply@site.example",
      }),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-detail")?.textContent,
      ).toContain("noreply@site.example"),
    );
    expect(host.textContent).not.toContain(
      "This site inherits the installation SMTP sender.",
    );
    expect(buttonByText(host, "Clear site sender")?.disabled).toBe(false);

    buttonByText(host, "Clear site sender")?.click();
    await vi.waitFor(() =>
      expect(updateInstallationSiteEmail).toHaveBeenNthCalledWith(3, 1, {
        smtp_from_address: null,
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain(
        "This site inherits the installation SMTP sender.",
      ),
    );
    expect(senderInput?.value).toBe("");
    expect(buttonByText(host, "Clear site sender")?.disabled).toBe(true);

    buttonByText(host, "Clear site connection")?.click();
    await vi.waitFor(() =>
      expect(updateInstallationSiteEmail).toHaveBeenNthCalledWith(4, 1, {
        smtp_connection: null,
      }),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-detail")?.textContent,
      ).toContain("SMTP not configured"),
    );
    expect(host.querySelector("[data-site-id='1']")?.textContent).toContain(
      "SMTP not configured",
    );
    expect(buttonByText(host, "Clear site connection")?.disabled).toBe(true);
    cleanupApp(app, router);
  });

  it("keeps site SMTP state and draft on failure and disables controls while pending", async () => {
    const initial = site({
      smtp_configured: false,
      smtp_from_address: null,
    });
    vi.mocked(listInstallationSites).mockResolvedValue([initial]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    vi.mocked(getInstallationSite).mockResolvedValue(initial);
    let rejectUpdate!: (reason?: unknown) => void;
    vi.mocked(updateInstallationSiteEmail).mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectUpdate = reject;
      }),
    );

    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );
    buttonByText(host, "Details")?.click();
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-smtp-connection-form"),
      ).not.toBeNull(),
    );
    const connectionInput = host.querySelector<HTMLInputElement>(
      ".installation-site-smtp-connection-form input:not(.var-input__autocomplete)",
    );
    const secret = "invalid-secret-value";
    await setNativeInput(connectionInput, secret);
    host
      .querySelector(".installation-site-smtp-connection-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(updateInstallationSiteEmail).toHaveBeenCalledWith(1, {
        smtp_connection: secret,
      }),
    );
    await vi.waitFor(() => {
      expect(connectionInput?.disabled).toBe(true);
      expect(buttonByText(host, "Set connection")?.disabled).toBe(true);
      expect(buttonByText(host, "Clear site connection")?.disabled).toBe(true);
      expect(buttonByText(host, "Save sender")?.disabled).toBe(true);
      expect(buttonByText(host, "Clear site sender")?.disabled).toBe(true);
    });

    rejectUpdate(new Error("invalid SMTP URL"));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "invalid SMTP URL",
      ),
    );
    await vi.waitFor(() => expect(connectionInput?.disabled).toBe(false));
    expect(connectionInput?.value).toBe(secret);
    expect(
      host.querySelector(".installation-site-detail")?.textContent,
    ).toContain("SMTP not configured");
    expect(host.querySelector("[data-site-id='1']")?.textContent).toContain(
      "SMTP not configured",
    );
    expect(host.textContent).not.toContain(secret);
    cleanupApp(app, router);
  });

  it("resets site SMTP drafts when switching sites and shows an inherited sender", async () => {
    const first = site();
    const second = site({
      id: 2,
      hostname: "second.example",
      site_name: "Second site",
      smtp_configured: false,
      smtp_from_address: null,
    });
    vi.mocked(listInstallationSites).mockResolvedValue([first, second]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    vi.mocked(getInstallationSite).mockImplementation(id =>
      Promise.resolve(id === 1 ? first : second),
    );

    const { app, host, router } = await mountInstallationComponent(
      InstallationSitesPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("second.example"),
    );
    const firstRow = host.querySelector<HTMLElement>("[data-site-id='1']");
    buttonByText(firstRow as HTMLElement, "Details")?.click();
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-detail")?.textContent,
      ).toContain("noreply@active.example"),
    );
    const connectionInput = host.querySelector<HTMLInputElement>(
      ".installation-site-smtp-connection-form input:not(.var-input__autocomplete)",
    );
    const senderInput = host.querySelector<HTMLInputElement>(
      ".installation-site-smtp-sender-form input:not(.var-input__autocomplete)",
    );
    expect(senderInput?.value).toBe("noreply@active.example");
    await setNativeInput(connectionInput, "smtps://draft:secret@example:465");
    await setNativeInput(senderInput, "draft@active.example");

    const secondRow = host.querySelector<HTMLElement>("[data-site-id='2']");
    buttonByText(secondRow as HTMLElement, "Details")?.click();
    await vi.waitFor(() =>
      expect(
        host.querySelector(".installation-site-detail")?.textContent,
      ).toContain("second.example"),
    );
    await vi.waitFor(() => {
      expect(
        host.querySelector<HTMLInputElement>(
          ".installation-site-smtp-connection-form input:not(.var-input__autocomplete)",
        )?.value,
      ).toBe("");
      expect(
        host.querySelector<HTMLInputElement>(
          ".installation-site-smtp-sender-form input:not(.var-input__autocomplete)",
        )?.value,
      ).toBe("");
    });
    expect(host.textContent).toContain(
      "This site inherits the installation SMTP sender.",
    );
    expect(
      host.querySelector(".installation-site-detail")?.textContent,
    ).not.toContain("smtps://draft:secret@example:465");
    cleanupApp(app, router);
  });
});
