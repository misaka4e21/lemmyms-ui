import type {
  FederatedInstanceView,
  GetSiteResponse,
  ListCustomEmojisResponse,
  MyUserInfo,
  PagedResponse,
} from "lemmy-js-client";

export type AdminData = {
  site: GetSiteResponse;
  myUser?: MyUserInfo;
  instances?: PagedResponse<FederatedInstanceView>;
  emojis?: ListCustomEmojisResponse;
};
