import { shallowRef } from "vue";

export interface SharedSiteSettings {
  community_creation_admin_only?: boolean;
  default_post_listing_type?: string;
  default_post_listing_mode?: string;
  content_warning?: string | null;
}

export const sharedSiteSettings = shallowRef<SharedSiteSettings>();

export function setSharedSiteSettings(
  settings: SharedSiteSettings | undefined,
) {
  sharedSiteSettings.value = settings;
}
