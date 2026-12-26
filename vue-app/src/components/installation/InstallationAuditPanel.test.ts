import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/installationAdmin")>();
  return {
    ...actual,
    listInstallationAuditLog: vi.fn(),
  };
});

import InstallationAuditPanel from "./InstallationAuditPanel.vue";
import { cleanupApp, mountInstallationComponent } from "./test-helpers";
import {
  listInstallationAuditLog,
  type InstallationAuditLog,
} from "../../services/installationAdmin";

function auditEntry(id: number, action = "site.disable"): InstallationAuditLog {
  return {
    id,
    admin_id: 1,
    admin_username: "operator",
    action,
    target_kind: "site",
    target_id: String(id),
    details: {
      hostname: `site-${id}.example`,
      note: "<img src=x onerror=alert(1)>",
    },
    created_at: "2026-03-01T00:00:00Z",
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(listInstallationAuditLog).mockReset();
});

describe("deployment audit log panel", () => {
  it("loads ordered entries, escapes details, and appends the next page", async () => {
    const first = auditEntry(1);
    const second = auditEntry(2, "site.create");
    vi.mocked(listInstallationAuditLog)
      .mockResolvedValueOnce({ items: [first], next_page: "audit-2" })
      .mockResolvedValueOnce({
        items: [second],
        prev_page: "audit-0",
      });
    const { app, host, router } = await mountInstallationComponent(
      InstallationAuditPanel,
    );

    await vi.waitFor(() => expect(host.textContent).toContain("site.disable"));
    expect(host.textContent).toContain("Administrator: operator");
    expect(host.textContent).toContain("Target: site: 1");
    const details = host.querySelector(".installation-audit-details");
    expect(details?.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(host.querySelector("img")).toBeNull();

    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenCalledWith({
        page_cursor: "audit-2",
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("site.create"));
    expect(
      Array.from(host.querySelectorAll("[data-audit-id]")).map(element =>
        element.getAttribute("data-audit-id"),
      ),
    ).toEqual(["1", "2"]);
    cleanupApp(app, router);
  });

  it("ignores a stale pagination response", async () => {
    const first = auditEntry(1);
    const stale = auditEntry(2, "stale.action");
    const current = auditEntry(3, "current.action");
    let resolveStale!: (value: { items: InstallationAuditLog[] }) => void;
    vi.mocked(listInstallationAuditLog)
      .mockResolvedValueOnce({ items: [first], next_page: "audit-2" })
      .mockReturnValueOnce(
        new Promise(resolve => {
          resolveStale = resolve;
        }),
      )
      .mockResolvedValueOnce({ items: [current] });
    const { app, host, router } = await mountInstallationComponent(
      InstallationAuditPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("site.disable"));

    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenCalledTimes(2),
    );
    const pagination = () =>
      host.querySelector<
        HTMLElement & {
          __vueParentComponent?: {
            emit: (event: string, ...args: unknown[]) => void;
          };
        }
      >(".pagination");
    pagination()?.__vueParentComponent?.emit("change", "audit-2");
    await vi.waitFor(() =>
      expect(host.textContent).toContain("current.action"),
    );
    resolveStale({ items: [stale] });
    await Promise.resolve();
    await Promise.resolve();
    expect(host.textContent).not.toContain("stale.action");
    expect(
      Array.from(host.querySelectorAll("[data-audit-id]")).map(element =>
        element.getAttribute("data-audit-id"),
      ),
    ).toEqual(["1", "3"]);
    cleanupApp(app, router);
  });

  it("shows loading, empty, and error states", async () => {
    let resolveAudit!: (value: { items: InstallationAuditLog[] }) => void;
    vi.mocked(listInstallationAuditLog).mockReturnValue(
      new Promise(resolve => {
        resolveAudit = resolve;
      }),
    );
    let mounted = await mountInstallationComponent(InstallationAuditPanel);
    expect(mounted.host.textContent).toContain("Loading deployment audit log");
    resolveAudit({ items: [] });
    await vi.waitFor(() =>
      expect(mounted.host.textContent).toContain(
        "No deployment audit entries.",
      ),
    );
    cleanupApp(mounted.app, mounted.router);

    vi.mocked(listInstallationAuditLog).mockRejectedValue(
      new Error("audit failed"),
    );
    mounted = await mountInstallationComponent(InstallationAuditPanel);
    await vi.waitFor(() =>
      expect(
        mounted.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("audit failed"),
    );
    cleanupApp(mounted.app, mounted.router);
  });

  it("disables pagination while the next page is pending and keeps entries", async () => {
    let resolveNext!: (value: { items: InstallationAuditLog[] }) => void;
    vi.mocked(listInstallationAuditLog)
      .mockResolvedValueOnce({
        items: [auditEntry(1)],
        next_page: "audit-2",
      })
      .mockReturnValueOnce(
        new Promise(resolve => {
          resolveNext = resolve;
        }),
      );
    const { app, host, router } = await mountInstallationComponent(
      InstallationAuditPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("site.disable"));

    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenCalledWith({
        page_cursor: "audit-2",
        limit: 20,
      }),
    );
    expect(next()?.disabled).toBe(true);
    expect(host.textContent).toContain("site.disable");

    resolveNext({ items: [auditEntry(2, "site.create")] });
    await vi.waitFor(() => expect(host.textContent).toContain("site.create"));
    cleanupApp(app, router);
  });

  it("appends pages without duplicating existing entries", async () => {
    vi.mocked(listInstallationAuditLog)
      .mockResolvedValueOnce({
        items: [auditEntry(1), auditEntry(2, "site.create")],
        next_page: "audit-2",
      })
      .mockResolvedValueOnce({ items: [auditEntry(2, "site.create")] });
    const { app, host, router } = await mountInstallationComponent(
      InstallationAuditPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("site.disable"));

    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenLastCalledWith({
        page_cursor: "audit-2",
        limit: 20,
      }),
    );
    await vi.waitFor(() =>
      expect(
        Array.from(host.querySelectorAll("[data-audit-id]")).map(element =>
          element.getAttribute("data-audit-id"),
        ),
      ).toEqual(["1", "2"]),
    );
    cleanupApp(app, router);
  });

  it("keeps entries when a page fails and retries inline", async () => {
    vi.mocked(listInstallationAuditLog)
      .mockResolvedValueOnce({
        items: [auditEntry(1)],
        next_page: "audit-2",
      })
      .mockRejectedValueOnce(new Error("audit page failed"))
      .mockResolvedValueOnce({ items: [auditEntry(2, "site.create")] });
    const { app, host, router } = await mountInstallationComponent(
      InstallationAuditPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("site.disable"));

    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "audit page failed",
      ),
    );
    expect(host.textContent).toContain("site.disable");

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Retry")
      ?.click();
    await vi.waitFor(() =>
      expect(listInstallationAuditLog).toHaveBeenLastCalledWith({
        page_cursor: "audit-2",
        limit: 20,
      }),
    );
    await vi.waitFor(() =>
      expect(
        Array.from(host.querySelectorAll("[data-audit-id]")).map(element =>
          element.getAttribute("data-audit-id"),
        ),
      ).toEqual(["1", "2"]),
    );
    cleanupApp(app, router);
  });
});
