import { computed, ref } from "vue";

import { currentUser, currentUserStatus } from "./session";
import { sharedSiteSettings } from "./site";

const cookieName = "adultConsent";
const accepted = ref(hasAdultConsentCookie());

export const adultConsentRequired = computed(() => {
  const status = currentUserStatus.value;
  return Boolean(
    sharedSiteSettings.value?.content_warning?.trim() &&
    !currentUser.value &&
    (status === "anonymous" || status === "error") &&
    !accepted.value,
  );
});

export function hasAdultConsentCookie() {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some(cookie => cookie.trim() === `${cookieName}=true`);
}

export function refreshAdultConsent() {
  accepted.value = hasAdultConsentCookie();
}

export function acceptAdultConsent() {
  if (typeof document === "undefined") return;
  document.cookie = buildAdultConsentCookie(
    window.location.protocol === "https:",
  );
  accepted.value = true;
}

export function buildAdultConsentCookie(isSecure: boolean) {
  return `${cookieName}=true; Path=/; SameSite=Strict${isSecure ? "; Secure" : ""}`;
}
