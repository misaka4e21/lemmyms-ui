import { afterEach, describe, expect, it, vi } from "vitest";

import {
  communityOriginLocalSiteId,
  listAdminCommunities,
  setCommunityBan,
} from "./adminCommunities";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("admin community API", () => {
  it("lists local communities and omits empty query parameters", async () => {
    const page = {
      items: [{ community: { id: 8, name: "news" }, banned: false }],
      next_page: "next",
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(page));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      listAdminCommunities({
        view: "local",
        search_term: "   ",
        page_cursor: "",
        limit: 20,
      }),
    ).resolves.toEqual(page);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/admin/communities?view=local&limit=20",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("lists banned communities with trimmed search and cursor pagination", async () => {
    const page = {
      items: [{ community: { id: 9, name: "remote" }, banned: true }],
      prev_page: "prev",
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(page));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      listAdminCommunities({
        view: "banned",
        search_term: "  news  ",
        page_cursor: "a b",
        limit: 20,
      }),
    ).resolves.toEqual(page);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/admin/communities?view=banned&search_term=news&page_cursor=a+b&limit=20",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("surfaces administrator community listing errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "Not an admin" }, 403)),
    );

    await expect(listAdminCommunities({ view: "local" })).rejects.toThrow(
      "Not an admin",
    );
  });

  it("posts ban and unban requests and returns the updated view", async () => {
    const updated = {
      community: { id: 9, name: "remote" },
      banned: true,
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      setCommunityBan({ community_id: 9, banned: true, reason: "spam" }),
    ).resolves.toEqual(updated);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/admin/communities/ban",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          community_id: 9,
          banned: true,
          reason: "spam",
        }),
      }),
    );
  });

  it("surfaces community ban errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: "Cannot ban local community" }, 400),
        ),
    );

    await expect(
      setCommunityBan({ community_id: 8, banned: true, reason: "spam" }),
    ).rejects.toThrow("Cannot ban local community");
  });

  it("reads the owning local site id from community data", () => {
    expect(
      communityOriginLocalSiteId({ id: 8, origin_local_site_id: 2 } as never),
    ).toBe(2);
    expect(
      communityOriginLocalSiteId({ id: 9, origin_local_site_id: 3 } as never),
    ).toBe(3);
    expect(communityOriginLocalSiteId({ id: 10 } as never)).toBeUndefined();
  });
});
