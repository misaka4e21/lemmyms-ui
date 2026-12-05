import { afterEach, describe, expect, it, vi } from "vitest";
import { lemmyApi } from "./api";
import { clearUnreadCounts, refreshUnreadCounts, unreadCounts } from "./unread";

const success = <T>(data: T) => ({ state: "success", data }) as never;

afterEach(() => {
  clearUnreadCounts();
  vi.restoreAllMocks();
});

describe("unread counts", () => {
  it("maps notification and community invitation counts", async () => {
    vi.spyOn(lemmyApi, "getUnreadCounts").mockResolvedValue(
      success({
        notification_count: 3,
        community_invitation_count: 2,
      }),
    );
    await refreshUnreadCounts();
    expect(unreadCounts.value).toEqual({
      notificationCount: 3,
      communityInvitationCount: 2,
    });
  });

  it("keeps the previous counts when a refresh fails", async () => {
    vi.spyOn(lemmyApi, "getUnreadCounts").mockResolvedValueOnce(
      success({
        notification_count: 4,
        community_invitation_count: 1,
      }),
    );
    await refreshUnreadCounts();
    vi.spyOn(lemmyApi, "getUnreadCounts").mockResolvedValueOnce({
      state: "failed",
      err: new Error("offline"),
    } as never);
    await expect(refreshUnreadCounts()).rejects.toThrow();
    expect(unreadCounts.value).toEqual({
      notificationCount: 4,
      communityInvitationCount: 1,
    });
  });

  it("clears the counts on logout", () => {
    unreadCounts.value = {
      notificationCount: 3,
      communityInvitationCount: 2,
    };
    clearUnreadCounts();
    expect(unreadCounts.value).toEqual({
      notificationCount: 0,
      communityInvitationCount: 0,
    });
  });
});
