import { afterEach, describe, expect, it, vi } from "vitest";
import { lemmyApi } from "./api";
import {
  inviteCommunityMember,
  listCommunityInvitations,
  resolvePersonByUsername,
  respondCommunityInvitation,
} from "./communityInvitations";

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

describe("community invitation API", () => {
  it("posts an invitation request", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ added: false, invitation: { id: 3 } }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await inviteCommunityMember({
      community_id: 7,
      person_id: 9,
      add_directly: true,
    });

    expect(response).toEqual({ added: false, invitation: { id: 3 } });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/community/invitation",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          community_id: 7,
          person_id: 9,
          add_directly: true,
        }),
      }),
    );
  });

  it("lists pending invitations", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ invitations: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(listCommunityInvitations()).resolves.toEqual({
      invitations: [],
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/community/invitation/list",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("responds to an invitation", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ added: true, invitation: null }));
    vi.stubGlobal("fetch", fetchMock);

    await respondCommunityInvitation({ invitation_id: 3, accept: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v4/community/invitation/respond",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ invitation_id: 3, accept: true }),
      }),
    );
  });

  it("resolves a username to a person", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 9, name: "bob" } } }),
    );
    await expect(resolvePersonByUsername("@bob@example.com")).resolves.toEqual(
      expect.objectContaining({ id: 9 }),
    );
  });

  it("surfaces backend errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "No permission" }, 400)),
    );
    await expect(
      respondCommunityInvitation({ invitation_id: 3, accept: true }),
    ).rejects.toThrow("No permission");
  });
});
