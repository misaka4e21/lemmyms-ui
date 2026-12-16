import { shallowRef } from "vue";
import type { GetSiteResponse, SiteView } from "lemmy-js-client";

import { lemmyApi, requestError } from "./api";

export interface SharedSiteSettings {
  community_creation_admin_only?: boolean;
  default_post_listing_type?: string;
  default_post_listing_mode?: string;
  content_warning?: string | null;
}

export const sharedSiteSettings = shallowRef<SharedSiteSettings>();
export const sharedSite = shallowRef<GetSiteResponse>();
export const sharedSiteIdentity = shallowRef<{
  name?: string | null;
  icon?: string | null;
}>();

export function setSharedSiteSettings(
  settings: SharedSiteSettings | undefined,
) {
  sharedSiteSettings.value = settings;
  if (settings === undefined) {
    sharedSite.value = undefined;
    sharedSiteIdentity.value = undefined;
  }
}

function settingsFromSite(site: GetSiteResponse): SharedSiteSettings {
  return {
    ...site.site_view?.local_site,
    content_warning: site.site_view?.site?.content_warning,
  };
}

export function setSharedSite(site: GetSiteResponse | undefined) {
  if (!site) {
    setSharedSiteSettings(undefined);
    return;
  }
  sharedSite.value = site;
  sharedSiteIdentity.value = site.site_view?.site;
  setSharedSiteSettings(settingsFromSite(site));
}

export function setSharedSiteView(siteView: SiteView | undefined) {
  if (!siteView) return;
  if (sharedSite.value) {
    sharedSite.value = {
      ...sharedSite.value,
      site_view: { ...sharedSite.value.site_view, ...siteView },
    };
  }
  if (siteView.site) sharedSiteIdentity.value = siteView.site;
  setSharedSiteSettings({
    ...sharedSiteSettings.value,
    ...siteView.local_site,
    ...(siteView.site
      ? { content_warning: siteView.site.content_warning }
      : {}),
  });
}

export function updateSharedSiteSettings(patch: Partial<SharedSiteSettings>) {
  if (!sharedSiteSettings.value) return;
  sharedSiteSettings.value = { ...sharedSiteSettings.value, ...patch };
}

export function updateSharedSiteIdentity(identity: {
  name?: string | null;
  icon?: string | null;
}) {
  sharedSiteIdentity.value = { ...sharedSiteIdentity.value, ...identity };
}

export async function refreshSharedSite(): Promise<GetSiteResponse> {
  const result = await lemmyApi.getSite();
  if (result.state !== "success") throw requestError(result);
  setSharedSite(result.data);
  return result.data;
}
