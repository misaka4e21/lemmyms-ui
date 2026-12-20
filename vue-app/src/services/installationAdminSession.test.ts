import { afterEach, describe, expect, it, vi } from "vitest";

const admin = {
  id: 1,
  username: "operator",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: null,
};

function jsonResponse(body: unknown, status = 200, statusText = "") {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });
}

async function importSessionModule() {
  vi.resetModules();
  window.sessionStorage.clear();
  return import("./installationAdminSession");
}

function mockAuthenticationFetch() {
  return vi.fn().mockImplementation(async (input: string) => {
    if (input.endsWith("/login")) return jsonResponse({ jwt: "issued-jwt" });
    if (input.endsWith("/me")) return jsonResponse(admin);
    throw new Error(`Unexpected request: ${input}`);
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe("installation administration session", () => {
  it("restores a stored token and validates it through the current administrator endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(admin));
    vi.stubGlobal("fetch", fetchMock);
    const session = await importSessionModule();
    window.sessionStorage.setItem(
      session.INSTALLATION_ADMIN_TOKEN_KEY,
      "stored-jwt",
    );

    await expect(session.loadInstallationSession()).resolves.toEqual(admin);

    expect(session.installationSessionStatus.value).toBe("authenticated");
    expect(session.installationAdmin.value).toEqual(admin);
    expect(fetchMock).toHaveBeenCalledWith("/api/v4/installation/me", {
      method: "GET",
      headers: { Authorization: "Bearer stored-jwt" },
      body: undefined,
      credentials: "omit",
      cache: "no-store",
    });
  });

  it("signs in, stores the token in the browser tab, and loads the administrator", async () => {
    const fetchMock = mockAuthenticationFetch();
    vi.stubGlobal("fetch", fetchMock);
    const session = await importSessionModule();

    await expect(
      session.loginInstallationAdminSession({
        username: "operator",
        password: "valid-password",
      }),
    ).resolves.toEqual(admin);

    expect(session.installationSessionStatus.value).toBe("authenticated");
    expect(
      window.sessionStorage.getItem(session.INSTALLATION_ADMIN_TOKEN_KEY),
    ).toBe("issued-jwt");
    expect(Object.keys(window.sessionStorage)).toEqual([
      session.INSTALLATION_ADMIN_TOKEN_KEY,
    ]);
    expect(window.location.href).not.toContain("issued-jwt");
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/v4/installation/login",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/v4/installation/me",
      expect.objectContaining({
        headers: { Authorization: "Bearer issued-jwt" },
        credentials: "omit",
      }),
    );
  });

  it("falls back to memory when browser storage is restricted", async () => {
    const original = Object.getOwnPropertyDescriptor(window, "sessionStorage");
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get() {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    });
    try {
      vi.stubGlobal("fetch", mockAuthenticationFetch());
      vi.resetModules();
      const session = await import("./installationAdminSession");

      await expect(
        session.loginInstallationAdminSession({
          username: "operator",
          password: "valid-password",
        }),
      ).resolves.toEqual(admin);
      expect(session.installationSessionStatus.value).toBe("authenticated");
      expect(session.installationAdmin.value).toEqual(admin);
    } finally {
      if (original) Object.defineProperty(window, "sessionStorage", original);
    }
  });

  it("does not store a session after invalid credentials", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: "incorrect_login" }, 401, "Unauthorized"),
        ),
    );
    const session = await importSessionModule();

    await expect(
      session.loginInstallationAdminSession({
        username: "operator",
        password: "wrong-password",
      }),
    ).rejects.toMatchObject({ message: "incorrect_login", status: 401 });

    expect(session.installationSessionStatus.value).toBe("anonymous");
    expect(session.installationAdmin.value).toBeUndefined();
    expect(
      window.sessionStorage.getItem(session.INSTALLATION_ADMIN_TOKEN_KEY),
    ).toBeNull();
  });

  it("keeps the session when sign-out fails and clears it when revocation succeeds", async () => {
    const fetchMock = mockAuthenticationFetch();
    vi.stubGlobal("fetch", fetchMock);
    const session = await importSessionModule();
    await session.loginInstallationAdminSession({
      username: "operator",
      password: "valid-password",
    });

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "server_error" }, 500, "Server Error"),
    );
    await expect(
      session.logoutInstallationAdminSession(),
    ).rejects.toMatchObject({ message: "server_error", status: 500 });
    expect(session.installationSessionStatus.value).toBe("authenticated");
    expect(session.installationAdmin.value).toEqual(admin);
    expect(
      window.sessionStorage.getItem(session.INSTALLATION_ADMIN_TOKEN_KEY),
    ).toBe("issued-jwt");

    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true }));
    await session.logoutInstallationAdminSession();
    expect(session.installationSessionStatus.value).toBe("anonymous");
    expect(session.installationAdmin.value).toBeUndefined();
    expect(
      window.sessionStorage.getItem(session.INSTALLATION_ADMIN_TOKEN_KEY),
    ).toBeNull();
  });

  it("keeps the session after a rejected password change and clears it after success", async () => {
    const fetchMock = mockAuthenticationFetch();
    vi.stubGlobal("fetch", fetchMock);
    const session = await importSessionModule();
    await session.loginInstallationAdminSession({
      username: "operator",
      password: "valid-password",
    });
    const request = {
      current_password: "valid-password",
      new_password: "new-valid-password",
      new_password_verify: "new-valid-password",
    };

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "incorrect_login" }, 400, "Bad Request"),
    );
    await expect(
      session.changeInstallationAdminPasswordSession(request),
    ).rejects.toMatchObject({ message: "incorrect_login", status: 400 });
    expect(session.installationSessionStatus.value).toBe("authenticated");

    fetchMock.mockResolvedValueOnce(jsonResponse({ success: true }));
    await session.changeInstallationAdminPasswordSession(request);
    expect(session.installationSessionStatus.value).toBe("anonymous");
    expect(session.installationAdmin.value).toBeUndefined();
    expect(
      window.sessionStorage.getItem(session.INSTALLATION_ADMIN_TOKEN_KEY),
    ).toBeNull();
  });

  it("clears an expired session and notifies listeners once", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: "not_logged_in" }, 401, "Unauthorized"),
        ),
    );
    const session = await importSessionModule();
    window.sessionStorage.setItem(
      session.INSTALLATION_ADMIN_TOKEN_KEY,
      "expired-jwt",
    );
    const listener = vi.fn();
    const unsubscribe = session.onInstallationSessionEnded(listener);

    await expect(session.loadInstallationSession()).resolves.toBeUndefined();

    expect(listener).toHaveBeenCalledOnce();
    expect(session.installationSessionStatus.value).toBe("anonymous");
    expect(session.installationAdmin.value).toBeUndefined();
    expect(
      window.sessionStorage.getItem(session.INSTALLATION_ADMIN_TOKEN_KEY),
    ).toBeNull();
    unsubscribe();
  });

  it("does not notify for an already anonymous session", async () => {
    const session = await importSessionModule();
    const listener = vi.fn();
    session.onInstallationSessionEnded(listener);

    await expect(session.loadInstallationSession()).resolves.toBeUndefined();
    expect(listener).not.toHaveBeenCalled();
  });
});
