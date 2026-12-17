import type { Community, PagedResponse } from "lemmy-js-client";

import { apiFetch } from "./api";

export type AdminCommunityScope = "local" | "banned";

export type AdminCommunity = Community & {
  origin_local_site_id?: number;
};

export type AdminCommunityView = {
  community: AdminCommunity;
  banned: boolean;
};

export type AdminListCommunitiesRequest = {
  view?: AdminCommunityScope;
  search_term?: string;
  page_cursor?: string;
  limit?: number;
};

export type AdminBanCommunityRequest = {
  community_id: number;
  banned: boolean;
  reason: string;
};

function queryString(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export async function listAdminCommunities(
  request: AdminListCommunitiesRequest = {},
): Promise<PagedResponse<AdminCommunityView>> {
  const search = request.search_term?.trim();
  return apiFetch<PagedResponse<AdminCommunityView>>(
    `/api/v4/admin/communities${queryString({
      view: request.view,
      search_term: search || undefined,
      page_cursor: request.page_cursor,
      limit: request.limit,
    })}`,
  );
}

export async function setCommunityBan(
  request: AdminBanCommunityRequest,
): Promise<AdminCommunityView> {
  return apiFetch<AdminCommunityView>("/api/v4/admin/communities/ban", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function communityOriginLocalSiteId(
  community: Community,
): number | undefined {
  const origin = (community as AdminCommunity).origin_local_site_id;
  return typeof origin === "number" ? origin : undefined;
}
