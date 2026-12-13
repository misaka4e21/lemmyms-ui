import { afterEach, describe, expect, it, vi } from "vitest";
import { lemmyApi } from "./api";
import {
  clearUnreadCounts,
  refreshUnreadCounts,
  startUnreadPolling,
  stopUnreadPolling,
  unreadCounts,
} from "./unread";

const success = <T>(data: T) => ({ state: "success", data }) as never;

afterEach(() => {
  clearUnreadCounts();
  stopUnreadPolling();
  vi.useRealTimers();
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
      reportCount: 0,
      registrationApplicationCount: 0,
      pendingFollowCount: 0,
    });
  });

  it("maps moderation queue counts", async () => {
    vi.spyOn(lemmyApi, "getUnreadCounts").mockResolvedValue(
      success({
        notification_count: 1,
        community_invitation_count: 2,
        report_count: 4,
        registration_application_count: 5,
        pending_follow_count: 6,
      }),
    );
    await refreshUnreadCounts();
    expect(unreadCounts.value).toEqual({
      notificationCount: 1,
      communityInvitationCount: 2,
      reportCount: 4,
      registrationApplicationCount: 5,
      pendingFollowCount: 6,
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
      reportCount: 0,
      registrationApplicationCount: 0,
      pendingFollowCount: 0,
    });
  });

  it("clears the counts on logout", () => {
    unreadCounts.value = {
      notificationCount: 3,
      communityInvitationCount: 2,
      reportCount: 1,
      registrationApplicationCount: 1,
      pendingFollowCount: 1,
    };
    clearUnreadCounts();
    expect(unreadCounts.value).toEqual({
      notificationCount: 0,
      communityInvitationCount: 0,
      reportCount: 0,
      registrationApplicationCount: 0,
      pendingFollowCount: 0,
    });
  });

  it("polls while the document is visible", async () => {
    vi.useFakeTimers();
    const unread = vi
      .spyOn(lemmyApi, "getUnreadCounts")
      .mockResolvedValue(success({ notification_count: 1 }));
    startUnreadPolling(1_000);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(unread).toHaveBeenCalledOnce();
    stopUnreadPolling();
  });
});
