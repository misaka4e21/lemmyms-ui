import { shallowRef } from "vue";
import { lemmyApi, requestError } from "./api";

export type UnreadCounts = {
  notificationCount: number;
  communityInvitationCount: number;
  reportCount: number;
  registrationApplicationCount: number;
  pendingFollowCount: number;
};

function emptyCounts(): UnreadCounts {
  return {
    notificationCount: 0,
    communityInvitationCount: 0,
    reportCount: 0,
    registrationApplicationCount: 0,
    pendingFollowCount: 0,
  };
}

export const unreadCounts = shallowRef<UnreadCounts>(emptyCounts());

let requestId = 0;
let pollTimer: ReturnType<typeof setInterval> | undefined;

export const unreadPollingInterval = 30_000;

export async function refreshUnreadCounts(): Promise<void> {
  const current = ++requestId;
  const result = await lemmyApi.getUnreadCounts();
  if (result.state !== "success") throw requestError(result);
  if (current !== requestId) return;
  const data = result.data as {
    notification_count: number;
    community_invitation_count?: number;
    report_count?: number;
    registration_application_count?: number;
    pending_follow_count?: number;
  };
  unreadCounts.value = {
    notificationCount: data.notification_count ?? 0,
    communityInvitationCount: data.community_invitation_count ?? 0,
    reportCount: data.report_count ?? 0,
    registrationApplicationCount: data.registration_application_count ?? 0,
    pendingFollowCount: data.pending_follow_count ?? 0,
  };
}

function poll() {
  if (typeof document !== "undefined" && document.visibilityState !== "visible")
    return;
  void refreshUnreadCounts().catch(() => undefined);
}

export function startUnreadPolling(intervalMs = unreadPollingInterval) {
  if (pollTimer !== undefined) return;
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", poll);
  }
  pollTimer = setInterval(poll, intervalMs);
}

export function stopUnreadPolling() {
  if (pollTimer !== undefined) {
    clearInterval(pollTimer);
    pollTimer = undefined;
  }
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", poll);
  }
}

export function clearUnreadCounts() {
  requestId += 1;
  stopUnreadPolling();
  unreadCounts.value = emptyCounts();
}
