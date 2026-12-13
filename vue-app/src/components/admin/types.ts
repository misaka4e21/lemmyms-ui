import type {
  EditSite,
  FederatedInstanceView,
  GetSiteResponse,
  ListCustomEmojisResponse,
  MyUserInfo,
  PagedResponse,
} from "lemmy-js-client";

export type AdminSiteForm = EditSite & {
  ip_history_limit?: number;
  admin_ip_allowlist_enabled?: boolean;
};

export type AdminData = {
  site: GetSiteResponse;
  myUser?: MyUserInfo;
  instances?: PagedResponse<FederatedInstanceView>;
  emojis?: ListCustomEmojisResponse;
};
