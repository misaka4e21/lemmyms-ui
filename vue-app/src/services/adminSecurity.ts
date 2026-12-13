import type {
  AdminListUsers,
  AdminSameIpResponse,
  AdminUserSecurityView,
  PagedResponse,
} from "lemmy-js-client";

import { apiFetch, lemmyApi, requestError } from "./api";

export const screenedIpActions = ["block", "allow", "allow_admin"] as const;
export type ScreenedIpAction = (typeof screenedIpActions)[number];

export const adminActionKinds = [
  "logout_user",
  "disable_2fa",
  "create_screened_ip",
  "update_screened_ip",
  "delete_screened_ip",
] as const;
export type AdminActionKind = (typeof adminActionKinds)[number];

export type UserIpHistoryView = {
  ip_address: string;
  first_seen_at: string;
  last_seen_at: string;
};

export type AdminUserSecurity = AdminUserSecurityView & {
  registration_ip?: string;
  ip_history: UserIpHistoryView[];
};

export type AdminActionLogView = {
  id: number;
  local_site_id: number;
  actor_person_id?: number;
  actor_name: string;
  target_person_id?: number;
  target_name?: string;
  action: AdminActionKind;
  reason?: string;
  ip_address?: string;
  details: unknown;
  created_at: string;
};

export type ScreenedIpView = {
  id: number;
  ip_address: string;
  action: ScreenedIpAction;
  match_count: number;
  last_match_at?: string;
  created_at: string;
};

export type AdminListUsersRequest = AdminListUsers & {
  registration_ip?: string;
};

export type AdminSameIpRequest = {
  page_cursor?: string;
  limit?: number;
};

export type AdminSecurityLogsRequest = {
  target_person_id?: number;
  action?: AdminActionKind;
  page_cursor?: string;
  limit?: number;
};

export type ScreenedIpListRequest = {
  filter?: string;
  limit?: number;
};

export type CreateScreenedIpRequest = {
  ip_address: string;
  action: ScreenedIpAction;
};

export type EditScreenedIpRequest = {
  ip_address?: string;
  action?: ScreenedIpAction;
};

export function screenedIpActionLabelKey(action: ScreenedIpAction) {
  return `screened_ip_action_${action}`;
}

export function adminActionLabelKey(action: AdminActionKind) {
  return `admin_action_${action}`;
}

function queryString(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export async function getAccountSecurity(
  personId: number,
): Promise<AdminUserSecurity> {
  const result = await lemmyApi.adminGetUserSecurity(personId);
  if (result.state !== "success") throw requestError(result);
  return result.data as AdminUserSecurity;
}

export async function revokeAccountSessions(personId: number): Promise<void> {
  const result = await lemmyApi.adminLogoutUser(personId);
  if (result.state !== "success") throw requestError(result);
}

export async function disableAccountTotp(personId: number): Promise<void> {
  const result = await lemmyApi.adminDisableUserTotp(personId);
  if (result.state !== "success") throw requestError(result);
}

export async function listSameIpAccounts(
  personId: number,
  request: AdminSameIpRequest = {},
): Promise<AdminSameIpResponse> {
  const result = await lemmyApi.adminSameIp(personId, request);
  if (result.state !== "success") throw requestError(result);
  return result.data;
}

export async function listSecurityLogs(
  request: AdminSecurityLogsRequest = {},
): Promise<PagedResponse<AdminActionLogView>> {
  return apiFetch<PagedResponse<AdminActionLogView>>(
    `/api/v4/admin/security_logs${queryString(request)}`,
  );
}

export async function listScreenedIps(
  request: ScreenedIpListRequest = {},
): Promise<ScreenedIpView[]> {
  return apiFetch<ScreenedIpView[]>(
    `/api/v4/admin/screened_ips${queryString(request)}`,
  );
}

export async function createScreenedIp(
  request: CreateScreenedIpRequest,
): Promise<ScreenedIpView> {
  return apiFetch<ScreenedIpView>("/api/v4/admin/screened_ips", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function editScreenedIp(
  id: number,
  request: EditScreenedIpRequest,
): Promise<ScreenedIpView> {
  return apiFetch<ScreenedIpView>(`/api/v4/admin/screened_ips/${id}`, {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function deleteScreenedIp(id: number): Promise<void> {
  await apiFetch<unknown>(`/api/v4/admin/screened_ips/${id}`, {
    method: "DELETE",
  });
}
