import type { CommunityVisibility } from "lemmy-js-client";

type CommunityVisibilityTranslationKey =
  | "community_visibility_public"
  | "community_visibility_public_desc"
  | "community_visibility_unlisted"
  | "community_visibility_unlisted_desc"
  | "community_visibility_local_only_public"
  | "community_visibility_local_only_public_desc"
  | "community_visibility_local_only_private"
  | "community_visibility_local_only_private_desc"
  | "community_visibility_private"
  | "community_visibility_private_desc"
  | "community_visibility_home_hidden_public"
  | "community_visibility_home_hidden_public_desc"
  | "community_visibility_home_hidden_followers"
  | "community_visibility_home_hidden_followers_desc";

export type CommunityVisibilityOption = {
  value: CommunityVisibility;
  i18n: CommunityVisibilityTranslationKey;
  descriptionI18n: CommunityVisibilityTranslationKey;
};

export const COMMUNITY_VISIBILITY_OPTIONS: CommunityVisibilityOption[] = [
  {
    value: "public",
    i18n: "community_visibility_public",
    descriptionI18n: "community_visibility_public_desc",
  },
  {
    value: "unlisted",
    i18n: "community_visibility_unlisted",
    descriptionI18n: "community_visibility_unlisted_desc",
  },
  {
    value: "local_only_public",
    i18n: "community_visibility_local_only_public",
    descriptionI18n: "community_visibility_local_only_public_desc",
  },
  {
    value: "local_only_private",
    i18n: "community_visibility_local_only_private",
    descriptionI18n: "community_visibility_local_only_private_desc",
  },
  {
    value: "private",
    i18n: "community_visibility_private",
    descriptionI18n: "community_visibility_private_desc",
  },
  {
    value: "home_hidden_public",
    i18n: "community_visibility_home_hidden_public",
    descriptionI18n: "community_visibility_home_hidden_public_desc",
  },
  {
    value: "home_hidden_followers",
    i18n: "community_visibility_home_hidden_followers",
    descriptionI18n: "community_visibility_home_hidden_followers_desc",
  },
];
