import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./session", () => ({
  loadCurrentUser: vi.fn(),
  loadNavigationCurrentUser: vi.fn(),
}));

import { loadCurrentUser } from "./session";
import { loadAdminUser } from "./routeLoaders";

const mockedLoadCurrentUser = vi.mocked(loadCurrentUser);
const admin = {
  local_user_view: {
    person: { id: 1, name: "admin" },
    local_user: { admin: true },
  },
} as never;
const nonAdmin = {
  local_user_view: {
    person: { id: 2, name: "member" },
    local_user: { admin: false },
  },
} as never;
const account = {
  person: { id: 11, name: "alice" },
  local_user: { id: 11, email: "alice@example.test", admin: false },
  banned: false,
};

function route(personId: string) {
  return { params: { person_id: personId } } as never;
}

describe("admin user loader", () => {
  beforeEach(() => {
    mockedLoadCurrentUser.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads a site account for an administrator", async () => {
    mockedLoadCurrentUser.mockResolvedValue(admin);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(account), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await loadAdminUser(route("11"));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/admin/users/11",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(result).toEqual({ myUser: admin, user: account });
  });

  it("skips the account request for a non-administrator", async () => {
    mockedLoadCurrentUser.mockResolvedValue(nonAdmin);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await loadAdminUser(route("11"));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toEqual({ myUser: nonAdmin, user: undefined });
  });

  it("rejects an invalid account id before loading the account", async () => {
    await expect(loadAdminUser(route("not-a-number"))).rejects.toThrow(
      "Invalid account id.",
    );
    expect(mockedLoadCurrentUser).not.toHaveBeenCalled();
  });

  it("surfaces a backend error for a missing or foreign account", async () => {
    mockedLoadCurrentUser.mockResolvedValue(admin);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          statusText: "Forbidden",
        }),
      ),
    );

    await expect(loadAdminUser(route("12"))).rejects.toThrow("Forbidden");
  });
});
