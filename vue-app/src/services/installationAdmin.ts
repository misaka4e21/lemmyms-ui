import type {
  PagedResponse,
  PaginationCursor,
  RegistrationMode,
} from "lemmy-js-client";

import { ApiError } from "./api";

export const INSTALLATION_API_BASE = "/api/v4/installation";

export type InstallationSuccessResponse = {
  success: boolean;
};

export type InstallationAdminLogin = {
  username: string;
  password: string;
};

export type InstallationAdminLoginResponse = {
  jwt: string;
};

export type InstallationAdminView = {
  id: number;
  username: string;
  created_at: string;
  updated_at?: string | null;
};

export type InstallationAdminCreate = {
  username: string;
  password: string;
};

export type InstallationAdminPasswordChange = {
  current_password: string;
  new_password: string;
  new_password_verify: string;
};

export type InstallationSiteStatus = "active" | "disabled";

export type InstallationSiteView = {
  id: number;
  site_id: number;
  instance_id: number;
  hostname: string;
  site_name: string;
  status: InstallationSiteStatus;
  published_at: string;
  updated_at?: string | null;
  federation_enabled: boolean;
  registration_mode: RegistrationMode;
  local_users: number;
  local_posts: number;
  local_comments: number;
  local_communities: number;
  smtp_configured: boolean;
  smtp_from_address?: string | null;
};

export type InstallationCreateSite = {
  hostname: string;
  site_name: string;
  admin_username: string;
  admin_password: string;
  admin_email?: string;
  smtp_connection?: string;
  smtp_from_address?: string;
};

export type InstallationChangeHostname = {
  hostname: string;
};

export type InstallationSiteEmailUpdate = {
  smtp_connection?: string | null;
  smtp_from_address?: string | null;
};

export type InstallationRemovedSiteView = {
  hostname: string;
  removed_at: string;
};

export type InstallationSettingSource =
  "site" | "database" | "config" | "unset";

export type InstallationEmailSettingsView = {
  smtp_connection_configured: boolean;
  smtp_connection_source: InstallationSettingSource;
  smtp_from_address: string | null;
  smtp_from_address_source: InstallationSettingSource;
};

export type InstallationSiteEmailOverrideView = {
  local_site_id: number;
  hostname: string;
  smtp_connection_configured: boolean;
  smtp_from_address: string | null;
};

export type InstallationStartupSettingsView = {
  bind: string;
  port: number;
  tls_enabled: boolean;
  pictrs_configured: boolean;
  s3_configured: boolean;
  federation_worker_concurrency: number;
  json_logging: boolean;
};

export type InstallationSettingsView = {
  email: InstallationEmailSettingsView;
  site_email_overrides: InstallationSiteEmailOverrideView[];
  startup: InstallationStartupSettingsView;
};

export type InstallationEmailSettingsUpdate = {
  smtp_connection?: string | null;
  smtp_from_address?: string | null;
};

export type InstallationDenylistCreate = {
  domain: string;
  reason: string;
  expires_at?: number;
};

export type InstallationDenylistEntryView = {
  id: number;
  domain: string;
  reason: string;
  expires_at: string | null;
  expired: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string | null;
};

export type InstallationMediaDeletionView = {
  media_id: number;
  alias: string;
  content_hash: string;
  size_bytes: number;
  width: number;
  height: number;
  content_type: string;
  queued_at: string;
  attempts: number;
  last_attempt_at: string | null;
  last_error: string | null;
};

export type InstallationMediaRetryRequest = {
  media_ids?: number[];
};

export type InstallationMediaRetryResponse = {
  attempted: number;
  deleted: number;
  failed: number;
  remaining: number;
};

export type InstallationAuditLog = {
  id: number;
  admin_id: number | null;
  admin_username: string;
  action: string;
  target_kind: string;
  target_id: string | null;
  details: unknown;
  created_at: string;
};

export type InstallationPageParams = {
  page_cursor?: PaginationCursor;
  limit?: number;
};

export type InstallationAuthAdapter = {
  getToken: () => string | undefined;
  onUnauthorized: () => void;
};

let authAdapter: InstallationAuthAdapter = {
  getToken: () => undefined,
  onUnauthorized: () => undefined,
};

export function setInstallationAuthAdapter(
  adapter: InstallationAuthAdapter | undefined,
) {
  authAdapter = adapter ?? {
    getToken: () => undefined,
    onUnauthorized: () => undefined,
  };
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
};

function queryString(
  values: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

async function installationRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.auth !== false) {
    const token = authAdapter.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${INSTALLATION_API_BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    credentials: "omit",
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    if (response.status === 401 && options.auth !== false) {
      authAdapter.onUnauthorized();
    }
    const data = payload as { error?: string; message?: string } | undefined;
    throw new ApiError(
      data?.message ??
        data?.error ??
        response.statusText ??
        `Installation request failed (${response.status}).`,
      response.status,
      payload,
    );
  }
  return payload as T;
}

export function installationAdminLogin(
  request: InstallationAdminLogin,
): Promise<InstallationAdminLoginResponse> {
  return installationRequest("/login", {
    method: "POST",
    body: request,
    auth: false,
  });
}

export function installationAdminLogout(): Promise<InstallationSuccessResponse> {
  return installationRequest("/logout", { method: "POST" });
}

export function getInstallationAdminMe(): Promise<InstallationAdminView> {
  return installationRequest("/me");
}

export function changeInstallationAdminPassword(
  request: InstallationAdminPasswordChange,
): Promise<InstallationSuccessResponse> {
  return installationRequest("/password", { method: "PUT", body: request });
}

export function listInstallationAdmins(): Promise<InstallationAdminView[]> {
  return installationRequest("/admins");
}

export function createInstallationAdmin(
  request: InstallationAdminCreate,
): Promise<InstallationAdminView> {
  return installationRequest("/admins", { method: "POST", body: request });
}

export function deleteInstallationAdmin(
  id: number,
): Promise<InstallationSuccessResponse> {
  return installationRequest(`/admins/${id}`, { method: "DELETE" });
}

export function listInstallationSites(): Promise<InstallationSiteView[]> {
  return installationRequest("/sites");
}

export function getInstallationSite(id: number): Promise<InstallationSiteView> {
  return installationRequest(`/sites/${id}`);
}

export function createInstallationSite(
  request: InstallationCreateSite,
): Promise<InstallationSiteView> {
  return installationRequest("/sites", { method: "POST", body: request });
}

export function enableInstallationSite(
  id: number,
): Promise<InstallationSiteView> {
  return installationRequest(`/sites/${id}/enable`, { method: "PUT" });
}

export function disableInstallationSite(
  id: number,
): Promise<InstallationSiteView> {
  return installationRequest(`/sites/${id}/disable`, { method: "PUT" });
}

export function changeInstallationSiteHostname(
  id: number,
  request: InstallationChangeHostname,
): Promise<InstallationSiteView> {
  return installationRequest(`/sites/${id}/hostname`, {
    method: "PUT",
    body: request,
  });
}

export function updateInstallationSiteEmail(
  id: number,
  request: InstallationSiteEmailUpdate,
): Promise<InstallationSiteView> {
  return installationRequest(`/sites/${id}/email`, {
    method: "PUT",
    body: request,
  });
}

export function removeInstallationSite(
  id: number,
): Promise<InstallationSuccessResponse> {
  return installationRequest(`/sites/${id}`, { method: "DELETE" });
}

export function listRemovedInstallationSites(): Promise<
  InstallationRemovedSiteView[]
> {
  return installationRequest("/removed-sites");
}

export function getInstallationSettings(): Promise<InstallationSettingsView> {
  return installationRequest("/settings");
}

export function updateInstallationEmailSettings(
  request: InstallationEmailSettingsUpdate,
): Promise<InstallationSettingsView> {
  return installationRequest("/settings/email", {
    method: "PUT",
    body: request,
  });
}

export function listInstallationDenylist(): Promise<
  InstallationDenylistEntryView[]
> {
  return installationRequest("/denylist");
}

export function createInstallationDenylist(
  request: InstallationDenylistCreate,
): Promise<InstallationDenylistEntryView> {
  return installationRequest("/denylist", { method: "POST", body: request });
}

export function deleteInstallationDenylist(
  id: number,
): Promise<InstallationSuccessResponse> {
  return installationRequest(`/denylist/${id}`, { method: "DELETE" });
}

export function listInstallationMediaDeletionQueue(
  params: InstallationPageParams = {},
): Promise<PagedResponse<InstallationMediaDeletionView>> {
  return installationRequest(
    `/media/deletion-queue${queryString({
      page_cursor: params.page_cursor,
      limit: params.limit,
    })}`,
  );
}

export function retryInstallationMediaDeletion(
  request: InstallationMediaRetryRequest = {},
): Promise<InstallationMediaRetryResponse> {
  return installationRequest("/media/deletion-queue/retry", {
    method: "POST",
    body: request,
  });
}

export function listInstallationAuditLog(
  params: InstallationPageParams = {},
): Promise<PagedResponse<InstallationAuditLog>> {
  return installationRequest(
    `/audit${queryString({
      page_cursor: params.page_cursor,
      limit: params.limit,
    })}`,
  );
}
