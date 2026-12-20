import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/confirmation", () => ({
  confirmWithVarlet: vi.fn(),
}));

vi.mock("../../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/installationAdmin")>();
  return {
    ...actual,
    listInstallationAdmins: vi.fn(),
    createInstallationAdmin: vi.fn(),
    deleteInstallationAdmin: vi.fn(),
  };
});

import InstallationAdminsPanel from "./InstallationAdminsPanel.vue";
import {
  buttonByText,
  cleanupApp,
  mountInstallationComponent,
  setNativeInput,
} from "./test-helpers";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  createInstallationAdmin,
  deleteInstallationAdmin,
  listInstallationAdmins,
  type InstallationAdminView,
} from "../../services/installationAdmin";

const currentAdmin: InstallationAdminView = {
  id: 1,
  username: "root_operator",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: null,
};
const otherAdmin: InstallationAdminView = {
  id: 2,
  username: "second_operator",
  created_at: "2026-01-02T00:00:00Z",
  updated_at: null,
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(confirmWithVarlet).mockReset();
  vi.mocked(listInstallationAdmins).mockReset();
  vi.mocked(createInstallationAdmin).mockReset();
  vi.mocked(deleteInstallationAdmin).mockReset();
});

describe("deployment administrators panel", () => {
  it("lists administrators without hashes and disables deletion of the current account", async () => {
    vi.mocked(listInstallationAdmins).mockResolvedValue([
      { ...currentAdmin, password_encrypted: "$2b$secret-hash" },
      otherAdmin,
    ] as InstallationAdminView[]);
    const { app, host, router } = await mountInstallationComponent(
      InstallationAdminsPanel,
      { currentAdminId: 1 },
    );

    await vi.waitFor(() => expect(host.textContent).toContain("root_operator"));
    expect(host.textContent).toContain("second_operator");
    expect(host.textContent).not.toContain("secret-hash");
    expect(host.textContent).not.toContain("password_encrypted");
    const deleteButtons = Array.from(
      host.querySelectorAll<HTMLButtonElement>("button"),
    ).filter(button => button.textContent?.trim() === "Delete");
    expect(deleteButtons).toHaveLength(2);
    expect(deleteButtons[0]?.disabled).toBe(true);
    expect(deleteButtons[1]?.disabled).toBe(false);
    cleanupApp(app, router);
  });

  it("shows loading, empty, and error states", async () => {
    vi.mocked(listInstallationAdmins).mockResolvedValueOnce([]);
    let mounted = await mountInstallationComponent(InstallationAdminsPanel);
    await vi.waitFor(() =>
      expect(mounted.host.textContent).toContain(
        "No deployment administrators.",
      ),
    );
    cleanupApp(mounted.app, mounted.router);

    vi.mocked(listInstallationAdmins).mockRejectedValue(
      new Error("admin list failed"),
    );
    mounted = await mountInstallationComponent(InstallationAdminsPanel);
    await vi.waitFor(() =>
      expect(
        mounted.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("admin list failed"),
    );
    cleanupApp(mounted.app, mounted.router);
  });

  it("creates an administrator, refreshes the list, and preserves the list on errors", async () => {
    const created: InstallationAdminView = {
      id: 3,
      username: "new_operator",
      created_at: "2026-01-03T00:00:00Z",
      updated_at: null,
    };
    vi.mocked(listInstallationAdmins)
      .mockResolvedValueOnce([currentAdmin])
      .mockResolvedValue([currentAdmin, created]);
    vi.mocked(createInstallationAdmin).mockResolvedValue(created);
    const { app, host, router } = await mountInstallationComponent(
      InstallationAdminsPanel,
      { currentAdminId: 1 },
    );
    await vi.waitFor(() => expect(host.textContent).toContain("root_operator"));

    const inputs = host.querySelectorAll<HTMLInputElement>(
      ".installation-admin-create-form input:not(.var-input__autocomplete)",
    );
    await setNativeInput(inputs[0], "new_operator");
    await setNativeInput(inputs[1], "valid-new-password");
    buttonByText(host, "Create deployment administrator")?.click();
    await vi.waitFor(() =>
      expect(createInstallationAdmin).toHaveBeenCalledWith({
        username: "new_operator",
        password: "valid-new-password",
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("new_operator"));
    expect(host.textContent).not.toContain("valid-new-password");
    expect(
      host.querySelectorAll<HTMLInputElement>(
        ".installation-admin-create-form input:not(.var-input__autocomplete)",
      )[1]?.value,
    ).toBe("");

    vi.mocked(listInstallationAdmins).mockResolvedValue([
      currentAdmin,
      created,
    ]);
    vi.mocked(createInstallationAdmin).mockRejectedValue(
      new Error("username already exists"),
    );
    await setNativeInput(inputs[0], "new_operator");
    await setNativeInput(inputs[1], "another-valid-password");
    buttonByText(host, "Create deployment administrator")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "username already exists",
      ),
    );
    expect(host.querySelectorAll("[data-admin-id]")).toHaveLength(2);
    cleanupApp(app, router);
  });

  it("supports cancel, rejection, and confirmed deletion of another administrator", async () => {
    vi.mocked(listInstallationAdmins)
      .mockResolvedValueOnce([currentAdmin, otherAdmin])
      .mockResolvedValue([currentAdmin]);
    vi.mocked(deleteInstallationAdmin).mockResolvedValue({ success: true });
    vi.mocked(confirmWithVarlet)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationAdminsPanel,
      { currentAdminId: 1 },
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("second_operator"),
    );

    const otherDelete = () =>
      host
        .querySelector('[data-admin-id="2"]')
        ?.querySelector<HTMLButtonElement>("button");
    otherDelete()?.click();
    await vi.waitFor(() => expect(confirmWithVarlet).toHaveBeenCalledOnce());
    expect(deleteInstallationAdmin).not.toHaveBeenCalled();

    vi.mocked(deleteInstallationAdmin).mockRejectedValueOnce(
      new Error("cannot delete last administrator"),
    );
    otherDelete()?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "cannot delete last administrator",
      ),
    );
    expect(host.querySelector('[data-admin-id="2"]')).not.toBeNull();

    vi.mocked(confirmWithVarlet).mockResolvedValueOnce(true);
    otherDelete()?.click();
    await vi.waitFor(() =>
      expect(deleteInstallationAdmin).toHaveBeenCalledWith(2),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[data-admin-id="2"]')).toBeNull(),
    );
    cleanupApp(app, router);
  });
});
