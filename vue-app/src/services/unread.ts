import { shallowRef } from "vue";
import { lemmyApi, requestError } from "./api";

export type UnreadCounts = {
  notificationCount: number;
  communityInvitationCount: number;
};

function emptyCounts(): UnreadCounts {
  return { notificationCount: 0, communityInvitationCount: 0 };
}

export const unreadCounts = shallowRef<UnreadCounts>(emptyCounts());

let requestId = 0;

export async function refreshUnreadCounts(): Promise<void> {
  const current = ++requestId;
  const result = await lemmyApi.getUnreadCounts();
  if (result.state !== "success") throw requestError(result);
  if (current !== requestId) return;
  const data = result.data as {
    notification_count: number;
    community_invitation_count?: number;
  };
  unreadCounts.value = {
    notificationCount: data.notification_count ?? 0,
    communityInvitationCount: data.community_invitation_count ?? 0,
  };
}

export function clearUnreadCounts() {
  requestId += 1;
  unreadCounts.value = emptyCounts();
}
