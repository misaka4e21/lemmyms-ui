import { afterEach, describe, expect, it, vi } from "vitest";
import { lemmyApi } from "./api";
import {
  adminActionLabelKey,
  adminActionKinds,
  createScreenedIp,
  deleteScreenedIp,
  disableAccountTotp,
  editScreenedIp,
  getAccountSecurity,
  listSameIpAccounts,
  listScreenedIps,
  listSecurityLogs,
  revokeAccountSessions,
  screenedIpActionLabelKey,
  screenedIpActions,
} from "./adminSecurity";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const success = <T>(data: T) => ({ state: "success", data }) as never;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("admin security API", () => {
  it("maps action labels", () => {
    expect(screenedIpActions).toEqual(["block", "allow", "allow_admin"]);
    expect(adminActionKinds).toEqual([
      "logout_user",
      "disable_2fa",
      "create_screened_ip",
      "update_screened_ip",
      "delete_screened_ip",
    ]);
    expect(screenedIpActionLabelKey("allow_admin")).toBe(
      "screened_ip_action_allow_admin",
    );
    expect(adminActionLabelKey("disable_2fa")).toBe("admin_action_disable_2fa");
  });

  it("reads the account security summary", async () => {
    const security = {
      user: { person: { id: 11 } },
      totp_2fa_enabled: true,
      email_verified: true,
      accepted_application: false,
      registration_ip: "203.0.113.4",
      last_ip: "203.0.113.9",
      ip_history: [
        {
          ip_address: "203.0.113.9",
          first_seen_at: "2026-01-01T00:00:00Z",
          last_seen_at: "2026-01-02T00:00:00Z",
        },
      ],
      sessions: [
        {
          published_at: "2026-01-02T00:00:00Z",
          ip: "203.0.113.9",
          user_agent: "Test browser",
        },
      ],
    };
    vi.spyOn(lemmyApi, "adminGetUserSecurity").mockResolvedValue(
      success(security),
    );

    await expect(getAccountSecurity(11)).resolves.toEqual(security);
    expect(lemmyApi.adminGetUserSecurity).toHaveBeenCalledWith(11);
  });

  it("surfaces a security summary error", async () => {
    vi.spyOn(lemmyApi, "adminGetUserSecurity").mockResolvedValue({
      state: "failed",
      err: new Error("No permission"),
    } as never);

    await expect(getAccountSecurity(11)).rejects.toThrow("No permission");
  });

  it("revokes all sessions and disables TOTP", async () => {
    vi.spyOn(lemmyApi, "adminLogoutUser").mockResolvedValue(success({}));
    vi.spyOn(lemmyApi, "adminDisableUserTotp").mockResolvedValue(success({}));

    await revokeAccountSessions(11);
    await disableAccountTotp(11);

    expect(lemmyApi.adminLogoutUser).toHaveBeenCalledWith(11);
    expect(lemmyApi.adminDisableUserTotp).toHaveBeenCalledWith(11);
  });

  it("surfaces a failed session revocation", async () => {
    vi.spyOn(lemmyApi, "adminLogoutUser").mockResolvedValue({
      state: "failed",
      err: new Error("Not higher admin"),
    } as never);

    await expect(revokeAccountSessions(11)).rejects.toThrow("Not higher admin");
  });

  it("lists same-IP accounts", async () => {
    const response = {
      users: [{ person: { id: 12, name: "bob" } }],
      total: 1,
    };
    vi.spyOn(lemmyApi, "adminSameIp").mockResolvedValue(success(response));

    await expect(
      listSameIpAccounts(11, { page_cursor: "next", limit: 20 }),
    ).resolves.toEqual(response);
    expect(lemmyApi.adminSameIp).toHaveBeenCalledWith(11, {
      page_cursor: "next",
      limit: 20,
    });
  });

  it("lists security logs with encoded filters", async () => {
    const page = {
      items: [
        {
          id: 1,
          local_site_id: 1,
          actor_name: "admin",
          action: "logout_user",
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(page));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      listSecurityLogs({
        target_person_id: 11,
        action: "logout_user",
        page_cursor: "a b",
        limit: 20,
      }),
    ).resolves.toEqual(page);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/admin/security_logs?target_person_id=11&action=logout_user&page_cursor=a+b&limit=20",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("lists, creates, edits and deletes screened IP rules", async () => {
    const rule = {
      id: 4,
      ip_address: "203.0.113.0/24",
      action: "block",
      match_count: 2,
      created_at: "2026-01-01T00:00:00Z",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([rule]))
      .mockResolvedValueOnce(jsonResponse(rule))
      .mockResolvedValueOnce(jsonResponse({ ...rule, action: "allow" }))
      .mockResolvedValueOnce(jsonResponse({}));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      listScreenedIps({ filter: "203.0.113.0/24" }),
    ).resolves.toEqual([rule]);
    await expect(
      createScreenedIp({ ip_address: "203.0.113.0/24", action: "block" }),
    ).resolves.toEqual(rule);
    await expect(editScreenedIp(4, { action: "allow" })).resolves.toEqual({
      ...rule,
      action: "allow",
    });
    await deleteScreenedIp(4);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/v4/admin/screened_ips?filter=203.0.113.0%2F24",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/v4/admin/screened_ips",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          ip_address: "203.0.113.0/24",
          action: "block",
        }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/v4/admin/screened_ips/4",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ action: "allow" }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/api/v4/admin/screened_ips/4",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("surfaces screened IP errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "Duplicate rule" }, 400)),
    );

    await expect(
      createScreenedIp({ ip_address: "203.0.113.0/24", action: "block" }),
    ).rejects.toThrow("Duplicate rule");
  });
});
