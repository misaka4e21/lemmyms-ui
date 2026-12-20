import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/confirmation", () => ({
  confirmWithVarlet: vi.fn(),
}));

vi.mock("../../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/installationAdmin")>();
  return {
    ...actual,
    listInstallationDenylist: vi.fn(),
    createInstallationDenylist: vi.fn(),
    deleteInstallationDenylist: vi.fn(),
  };
});

import InstallationDenylistPanel from "./InstallationDenylistPanel.vue";
import {
  buttonByText,
  cleanupApp,
  emitVarletValue,
  mountInstallationComponent,
  setNativeInput,
} from "./test-helpers";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  createInstallationDenylist,
  deleteInstallationDenylist,
  listInstallationDenylist,
  type InstallationDenylistEntryView,
} from "../../services/installationAdmin";

const entry: InstallationDenylistEntryView = {
  id: 4,
  domain: "evil.example",
  reason: "spam",
  expires_at: "2027-01-01T00:00:00Z",
  expired: false,
  created_by: 9,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: null,
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(confirmWithVarlet).mockReset();
  vi.mocked(listInstallationDenylist).mockReset();
  vi.mocked(createInstallationDenylist).mockReset();
  vi.mocked(deleteInstallationDenylist).mockReset();
});

describe("global instance denylist panel", () => {
  it("lists permanent, expiring, and expired entries and keeps entries on invalid refreshes", async () => {
    const permanent = {
      ...entry,
      id: 5,
      domain: "permanent.example",
      expires_at: null,
      expired: false,
    };
    const expired = {
      ...entry,
      id: 6,
      domain: "expired.example",
      expired: true,
    };
    vi.mocked(listInstallationDenylist).mockResolvedValue([
      entry,
      permanent,
      expired,
    ]);
    const { app, host, router } = await mountInstallationComponent(
      InstallationDenylistPanel,
    );

    await vi.waitFor(() => expect(host.textContent).toContain("evil.example"));
    expect(host.textContent).toContain("permanent.example");
    expect(host.textContent).toContain("Does not expire");
    expect(host.textContent).toContain("Expired");
    expect(host.textContent).toContain("Creator: #9");
    expect(host.textContent).toContain("spam");

    vi.mocked(listInstallationDenylist).mockResolvedValueOnce(
      undefined as never,
    );
    buttonByText(host, "Refresh")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "invalid denylist",
      ),
    );
    expect(host.querySelectorAll("[data-denylist-id]")).toHaveLength(3);
    cleanupApp(app, router);
  });

  it("creates an expiring denial, converts milliseconds to seconds, and locks pending submission", async () => {
    const created: InstallationDenylistEntryView = {
      ...entry,
      id: 10,
      domain: "new.example",
      reason: "abuse",
    };
    vi.mocked(listInstallationDenylist)
      .mockResolvedValueOnce([])
      .mockResolvedValue([created]);
    let resolveCreate!: (value: InstallationDenylistEntryView) => void;
    vi.mocked(createInstallationDenylist).mockReturnValue(
      new Promise(resolve => {
        resolveCreate = resolve;
      }),
    );
    const { app, host, router } = await mountInstallationComponent(
      InstallationDenylistPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("No global instance denials."),
    );

    const inputs = host.querySelectorAll<HTMLInputElement>(
      ".installation-denylist-create-form input",
    );
    await setNativeInput(inputs[0], "new.example");
    await setNativeInput(inputs[1], "abuse");
    await emitVarletValue(
      host,
      ".installation-denylist-create-form .var-date-input",
      1893456000000,
    );
    const createButton = buttonByText(host, "Add denial");
    createButton?.click();
    await vi.waitFor(() =>
      expect(createInstallationDenylist).toHaveBeenCalledWith({
        domain: "new.example",
        reason: "abuse",
        expires_at: 1893456000,
      }),
    );
    await vi.waitFor(() => expect(createButton?.disabled).toBe(true));
    resolveCreate(created);
    await vi.waitFor(() => expect(host.textContent).toContain("new.example"));
    expect(inputs[0]?.value).toBe("");
    expect(inputs[1]?.value).toBe("");
    cleanupApp(app, router);
  });

  it("creates a permanent denial and surfaces local-hostname validation errors", async () => {
    const permanent: InstallationDenylistEntryView = {
      ...entry,
      id: 11,
      domain: "permanent.example",
      expires_at: null,
    };
    vi.mocked(listInstallationDenylist)
      .mockResolvedValueOnce([])
      .mockResolvedValue([permanent])
      .mockResolvedValue([permanent]);
    vi.mocked(createInstallationDenylist)
      .mockResolvedValueOnce(permanent)
      .mockRejectedValueOnce(new Error("cant_block_local_instance"));
    const { app, host, router } = await mountInstallationComponent(
      InstallationDenylistPanel,
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("No global instance denials."),
    );
    const inputs = host.querySelectorAll<HTMLInputElement>(
      ".installation-denylist-create-form input",
    );

    await setNativeInput(inputs[0], "permanent.example");
    await setNativeInput(inputs[1], "spam");
    buttonByText(host, "Add denial")?.click();
    await vi.waitFor(() =>
      expect(createInstallationDenylist).toHaveBeenCalledWith({
        domain: "permanent.example",
        reason: "spam",
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("permanent.example"),
    );

    await setNativeInput(inputs[0], "local.example");
    await setNativeInput(inputs[1], "local");
    buttonByText(host, "Add denial")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "cant_block_local_instance",
      ),
    );
    expect(host.querySelectorAll("[data-denylist-id]")).toHaveLength(1);
    cleanupApp(app, router);
  });

  it("cancels and confirms deletion while preserving rows on failure", async () => {
    vi.mocked(listInstallationDenylist)
      .mockResolvedValueOnce([entry])
      .mockResolvedValue([]);
    vi.mocked(deleteInstallationDenylist)
      .mockRejectedValueOnce(new Error("delete denied"))
      .mockResolvedValueOnce({ success: true });
    vi.mocked(confirmWithVarlet)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationDenylistPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("evil.example"));

    buttonByText(host, "Delete")?.click();
    await vi.waitFor(() => expect(confirmWithVarlet).toHaveBeenCalledOnce());
    expect(deleteInstallationDenylist).not.toHaveBeenCalled();

    buttonByText(host, "Delete")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "delete denied",
      ),
    );
    expect(host.querySelector('[data-denylist-id="4"]')).not.toBeNull();

    buttonByText(host, "Delete")?.click();
    await vi.waitFor(() =>
      expect(deleteInstallationDenylist).toHaveBeenCalledWith(4),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[data-denylist-id="4"]')).toBeNull(),
    );
    cleanupApp(app, router);
  });
});
