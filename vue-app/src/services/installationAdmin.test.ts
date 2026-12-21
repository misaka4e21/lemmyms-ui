import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "./api";
import {
  changeInstallationAdminPassword,
  changeInstallationSiteHostname,
  createInstallationAdmin,
  createInstallationDenylist,
  createInstallationSite,
  deleteInstallationAdmin,
  deleteInstallationDenylist,
  disableInstallationSite,
  enableInstallationSite,
  getInstallationAdminMe,
  getInstallationSettings,
  getInstallationSite,
  installationAdminLogin,
  installationAdminLogout,
  listInstallationAdmins,
  listInstallationAuditLog,
  listInstallationDenylist,
  listInstallationMediaDeletionQueue,
  listInstallationSites,
  listRemovedInstallationSites,
  removeInstallationSite,
  retryInstallationMediaDeletion,
  setInstallationAuthAdapter,
  updateInstallationEmailSettings,
  updateInstallationSiteEmail,
} from "./installationAdmin";

function jsonResponse(body: unknown, status = 200, statusText = "") {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  setInstallationAuthAdapter(undefined);
});

describe("installation administration API", () => {
  it("sends login without authorization and keeps deployment credentials isolated", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ jwt: "installation-jwt" }));
    vi.stubGlobal("fetch", fetchMock);
    const onUnauthorized = vi.fn();
    setInstallationAuthAdapter({
      getToken: () => "installation-jwt",
      onUnauthorized,
    });

    await expect(
      installationAdminLogin({ username: "operator", password: "secret" }),
    ).resolves.toEqual({ jwt: "installation-jwt" });

    expect(fetchMock).toHaveBeenCalledWith("/api/v4/installation/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "operator", password: "secret" }),
      credentials: "omit",
      cache: "no-store",
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("sends the deployment bearer token only on authenticated operations", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    const getToken = vi.fn(() => "installation-jwt");
    setInstallationAuthAdapter({ getToken, onUnauthorized: vi.fn() });

    await expect(getInstallationAdminMe()).resolves.toEqual({ id: 1 });

    expect(fetchMock).toHaveBeenCalledWith("/api/v4/installation/me", {
      method: "GET",
      headers: { Authorization: "Bearer installation-jwt" },
      body: undefined,
      credentials: "omit",
      cache: "no-store",
    });
    expect(getToken).toHaveBeenCalledOnce();
  });

  it("omits content type on authenticated requests without a body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ success: true }));
    vi.stubGlobal("fetch", fetchMock);
    setInstallationAuthAdapter({
      getToken: () => "installation-jwt",
      onUnauthorized: vi.fn(),
    });

    await installationAdminLogout();

    expect(fetchMock).toHaveBeenCalledWith("/api/v4/installation/logout", {
      method: "POST",
      headers: { Authorization: "Bearer installation-jwt" },
      body: undefined,
      credentials: "omit",
      cache: "no-store",
    });
  });

  it.each([
    [
      "changes the current password",
      () =>
        changeInstallationAdminPassword({
          current_password: "old-password",
          new_password: "new-password",
          new_password_verify: "new-password",
        }),
      "PUT",
      "/api/v4/installation/password",
      JSON.stringify({
        current_password: "old-password",
        new_password: "new-password",
        new_password_verify: "new-password",
      }),
    ],
    [
      "lists administrators",
      () => listInstallationAdmins(),
      "GET",
      "/api/v4/installation/admins",
      undefined,
    ],
    [
      "creates an administrator",
      () =>
        createInstallationAdmin({ username: "second", password: "valid-pass" }),
      "POST",
      "/api/v4/installation/admins",
      JSON.stringify({ username: "second", password: "valid-pass" }),
    ],
    [
      "deletes an administrator",
      () => deleteInstallationAdmin(7),
      "DELETE",
      "/api/v4/installation/admins/7",
      undefined,
    ],
    [
      "lists sites",
      () => listInstallationSites(),
      "GET",
      "/api/v4/installation/sites",
      undefined,
    ],
    [
      "reads one site",
      () => getInstallationSite(3),
      "GET",
      "/api/v4/installation/sites/3",
      undefined,
    ],
    [
      "creates a site",
      () =>
        createInstallationSite({
          hostname: "b.example",
          site_name: "Site B",
          admin_username: "alice",
          admin_password: "valid-pass",
        }),
      "POST",
      "/api/v4/installation/sites",
      JSON.stringify({
        hostname: "b.example",
        site_name: "Site B",
        admin_username: "alice",
        admin_password: "valid-pass",
      }),
    ],
    [
      "enables a site",
      () => enableInstallationSite(3),
      "PUT",
      "/api/v4/installation/sites/3/enable",
      undefined,
    ],
    [
      "disables a site",
      () => disableInstallationSite(3),
      "PUT",
      "/api/v4/installation/sites/3/disable",
      undefined,
    ],
    [
      "changes a site hostname",
      () => changeInstallationSiteHostname(3, { hostname: "new.example" }),
      "PUT",
      "/api/v4/installation/sites/3/hostname",
      JSON.stringify({ hostname: "new.example" }),
    ],
    [
      "updates a site SMTP sender",
      () =>
        updateInstallationSiteEmail(3, {
          smtp_from_address: "noreply@b.example",
        }),
      "PUT",
      "/api/v4/installation/sites/3/email",
      JSON.stringify({ smtp_from_address: "noreply@b.example" }),
    ],
    [
      "clears a site SMTP connection",
      () => updateInstallationSiteEmail(3, { smtp_connection: null }),
      "PUT",
      "/api/v4/installation/sites/3/email",
      JSON.stringify({ smtp_connection: null }),
    ],
    [
      "removes a site",
      () => removeInstallationSite(3),
      "DELETE",
      "/api/v4/installation/sites/3",
      undefined,
    ],
    [
      "lists removed sites",
      () => listRemovedInstallationSites(),
      "GET",
      "/api/v4/installation/removed-sites",
      undefined,
    ],
    [
      "reads deployment settings",
      () => getInstallationSettings(),
      "GET",
      "/api/v4/installation/settings",
      undefined,
    ],
    [
      "updates deployment email settings",
      () =>
        updateInstallationEmailSettings({
          smtp_connection: "smtps://user:pass@smtp.example:465",
          smtp_from_address: null,
        }),
      "PUT",
      "/api/v4/installation/settings/email",
      JSON.stringify({
        smtp_connection: "smtps://user:pass@smtp.example:465",
        smtp_from_address: null,
      }),
    ],
    [
      "lists the global denylist",
      () => listInstallationDenylist(),
      "GET",
      "/api/v4/installation/denylist",
      undefined,
    ],
    [
      "creates a global denial",
      () =>
        createInstallationDenylist({
          domain: "evil.example",
          reason: "spam",
          expires_at: 1893456000,
        }),
      "POST",
      "/api/v4/installation/denylist",
      JSON.stringify({
        domain: "evil.example",
        reason: "spam",
        expires_at: 1893456000,
      }),
    ],
    [
      "deletes a global denial",
      () => deleteInstallationDenylist(9),
      "DELETE",
      "/api/v4/installation/denylist/9",
      undefined,
    ],
    [
      "lists the media deletion queue",
      () =>
        listInstallationMediaDeletionQueue({
          page_cursor: "next-token",
          limit: 20,
        }),
      "GET",
      "/api/v4/installation/media/deletion-queue?page_cursor=next-token&limit=20",
      undefined,
    ],
    [
      "retries selected media deletions",
      () => retryInstallationMediaDeletion({ media_ids: [12, 15] }),
      "POST",
      "/api/v4/installation/media/deletion-queue/retry",
      JSON.stringify({ media_ids: [12, 15] }),
    ],
    [
      "retries all media deletions",
      () => retryInstallationMediaDeletion(),
      "POST",
      "/api/v4/installation/media/deletion-queue/retry",
      "{}",
    ],
    [
      "lists the audit log",
      () =>
        listInstallationAuditLog({ page_cursor: "audit-cursor", limit: 50 }),
      "GET",
      "/api/v4/installation/audit?page_cursor=audit-cursor&limit=50",
      undefined,
    ],
  ])("%s", async (_name, request, method, path, body) => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    setInstallationAuthAdapter({
      getToken: () => "installation-jwt",
      onUnauthorized: vi.fn(),
    });

    await request();

    const expectedHeaders =
      body === undefined
        ? { Authorization: "Bearer installation-jwt" }
        : {
            "Content-Type": "application/json",
            Authorization: "Bearer installation-jwt",
          };
    expect(fetchMock).toHaveBeenCalledWith(path, {
      method,
      headers: expectedHeaders,
      body,
      credentials: "omit",
      cache: "no-store",
    });
  });

  it("distinguishes an unauthorized deployment response", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: "not_logged_in" }, 401, "Unauthorized"),
        ),
    );
    const onUnauthorized = vi.fn();
    setInstallationAuthAdapter({
      getToken: () => "expired-jwt",
      onUnauthorized,
    });

    const request = getInstallationAdminMe();
    await expect(request).rejects.toMatchObject({
      name: "ApiError",
      message: "not_logged_in",
      status: 401,
    });
    await expect(request).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("does not report a rejected login as an expired session", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: "incorrect_login" }, 401, "Unauthorized"),
        ),
    );
    const onUnauthorized = vi.fn();
    setInstallationAuthAdapter({
      getToken: () => "existing-jwt",
      onUnauthorized,
    });

    await expect(
      installationAdminLogin({ username: "operator", password: "wrong" }),
    ).rejects.toMatchObject({ message: "incorrect_login", status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("parses message and fallback errors for other failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ message: "Denied" }, 403, "Forbidden"),
      )
      .mockResolvedValueOnce(
        new Response("not json", { status: 502, statusText: "Bad Gateway" }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const onUnauthorized = vi.fn();
    setInstallationAuthAdapter({
      getToken: () => "installation-jwt",
      onUnauthorized,
    });

    await expect(listInstallationSites()).rejects.toMatchObject({
      message: "Denied",
      status: 403,
    });
    await expect(listInstallationSites()).rejects.toMatchObject({
      message: "Bad Gateway",
      status: 502,
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
