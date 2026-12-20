import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/confirmation", () => ({
  confirmWithVarlet: vi.fn(),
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

vi.mock("../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../services/installationAdmin")>();
  return {
    ...actual,
    listInstallationSites: vi.fn(),
    listRemovedInstallationSites: vi.fn(),
    listInstallationAdmins: vi.fn(),
    getInstallationSettings: vi.fn(),
    listInstallationDenylist: vi.fn(),
    listInstallationMediaDeletionQueue: vi.fn(),
    listInstallationAuditLog: vi.fn(),
    disableInstallationSite: vi.fn(),
  };
});

import InstallationAdmin from "./InstallationAdmin.vue";
import {
  buttonByText,
  cleanupApp,
  clickInstallationTab,
  mountInstallationComponent,
} from "../components/installation/test-helpers";
import { confirmWithVarlet } from "../services/confirmation";
import {
  disableInstallationSite,
  getInstallationSettings,
  listInstallationAdmins,
  listInstallationAuditLog,
  listInstallationDenylist,
  listInstallationMediaDeletionQueue,
  listInstallationSites,
  listRemovedInstallationSites,
  type InstallationSiteView,
} from "../services/installationAdmin";

const activeSite: InstallationSiteView = {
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
  smtp_configured: false,
  smtp_from_address: null,
};

function resetListMocks() {
  vi.mocked(listInstallationSites).mockReset();
  vi.mocked(listRemovedInstallationSites).mockReset();
  vi.mocked(listInstallationAdmins).mockReset();
  vi.mocked(getInstallationSettings).mockReset();
  vi.mocked(listInstallationDenylist).mockReset();
  vi.mocked(listInstallationMediaDeletionQueue).mockReset();
  vi.mocked(listInstallationAuditLog).mockReset();
  vi.mocked(disableInstallationSite).mockReset();
}

function mockEmptyLists() {
  vi.mocked(listInstallationSites).mockResolvedValue([]);
  vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
  vi.mocked(listInstallationAdmins).mockResolvedValue([]);
  vi.mocked(listInstallationAuditLog).mockResolvedValue({ items: [] });
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(confirmWithVarlet).mockReset();
  resetListMocks();
});

describe("deployment administration section integration", () => {
  it("mounts and loads only the active section", async () => {
    mockEmptyLists();
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);

    await vi.waitFor(() =>
      expect(listInstallationSites).toHaveBeenCalledOnce(),
    );
    await vi.waitFor(() =>
      expect(listRemovedInstallationSites).toHaveBeenCalledOnce(),
    );
    expect(listInstallationAdmins).not.toHaveBeenCalled();
    expect(getInstallationSettings).not.toHaveBeenCalled();
    expect(listInstallationDenylist).not.toHaveBeenCalled();
    expect(listInstallationMediaDeletionQueue).not.toHaveBeenCalled();
    expect(listInstallationAuditLog).not.toHaveBeenCalled();

    await clickInstallationTab(host, "audit");
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenCalledOnce(),
    );
    expect(listInstallationSites).toHaveBeenCalledOnce();
    cleanupApp(app, router);
  });

  it("restores the selected section with browser back and forward", async () => {
    mockEmptyLists();
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);
    await vi.waitFor(() =>
      expect(listInstallationSites).toHaveBeenCalledOnce(),
    );

    await clickInstallationTab(host, "admins");
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation?tab=admins",
      ),
    );
    await vi.waitFor(() =>
      expect(listInstallationAdmins).toHaveBeenCalledOnce(),
    );

    router.back();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe("/installation"),
    );
    await vi.waitFor(() =>
      expect(listInstallationSites).toHaveBeenCalledTimes(2),
    );

    router.forward();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe(
        "/installation?tab=admins",
      ),
    );
    await vi.waitFor(() =>
      expect(listInstallationAdmins).toHaveBeenCalledTimes(2),
    );
    cleanupApp(app, router);
  });

  it("resets cursor pagination after returning to a paginated section", async () => {
    mockEmptyLists();
    vi.mocked(listInstallationAuditLog)
      .mockResolvedValueOnce({
        items: [
          {
            id: 1,
            admin_id: 1,
            admin_username: "operator",
            action: "site.create",
            target_kind: "site",
            target_id: "1",
            details: {},
            created_at: "2026-01-01T00:00:00Z",
          },
        ],
        next_page: "audit-2",
      })
      .mockResolvedValueOnce({
        items: [
          {
            id: 2,
            admin_id: 1,
            admin_username: "operator",
            action: "site.disable",
            target_kind: "site",
            target_id: "1",
            details: {},
            created_at: "2026-01-02T00:00:00Z",
          },
        ],
      })
      .mockResolvedValue({ items: [] });
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);
    await vi.waitFor(() =>
      expect(listInstallationSites).toHaveBeenCalledOnce(),
    );

    await clickInstallationTab(host, "audit");
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenNthCalledWith(1, {
        page_cursor: undefined,
        limit: 20,
      }),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector<HTMLButtonElement>('button[aria-label="Next"]'),
      ).not.toBeNull(),
    );
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenNthCalledWith(2, {
        page_cursor: "audit-2",
        limit: 20,
      }),
    );

    await clickInstallationTab(host, "sites");
    await vi.waitFor(() =>
      expect(listInstallationSites).toHaveBeenCalledTimes(2),
    );
    await clickInstallationTab(host, "audit");
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenNthCalledWith(3, {
        page_cursor: undefined,
        limit: 20,
      }),
    );
    cleanupApp(app, router);
  });

  it("shows confirmed backend data after a failed mutation when switching sections", async () => {
    vi.mocked(listInstallationSites).mockResolvedValue([activeSite]);
    vi.mocked(listRemovedInstallationSites).mockResolvedValue([]);
    vi.mocked(listInstallationAuditLog).mockResolvedValue({ items: [] });
    vi.mocked(disableInstallationSite).mockRejectedValue(
      new Error("site disable failed"),
    );
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    const { app, host, router } =
      await mountInstallationComponent(InstallationAdmin);
    await vi.waitFor(() =>
      expect(host.textContent).toContain("active.example"),
    );

    buttonByText(host, "Disable")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "site disable failed",
      ),
    );
    expect(host.querySelector('[data-site-id="1"]')?.textContent).toContain(
      "Active",
    );

    await clickInstallationTab(host, "audit");
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenCalledOnce(),
    );
    await clickInstallationTab(host, "sites");
    await vi.waitFor(() =>
      expect(listInstallationSites).toHaveBeenCalledTimes(2),
    );
    expect(host.querySelector('[data-site-id="1"]')?.textContent).toContain(
      "Active",
    );
    cleanupApp(app, router);
  });
});
