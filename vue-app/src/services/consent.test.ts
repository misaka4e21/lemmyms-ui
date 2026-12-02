import { afterEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";

import VarletImage from "../components/VarletImage.vue";
import {
  acceptAdultConsent,
  adultConsentRequired,
  buildAdultConsentCookie,
  refreshAdultConsent,
} from "./consent";
import { clearSession } from "./session";
import { setSharedSiteSettings } from "./site";

describe("adult content consent", () => {
  afterEach(() => {
    document.cookie = "adultConsent=; Path=/; Max-Age=0";
    clearSession();
    setSharedSiteSettings(undefined);
    refreshAdultConsent();
  });

  it("requires consent for anonymous visitors and accepts it for the site", () => {
    clearSession();
    setSharedSiteSettings({ content_warning: "Adults only" });
    refreshAdultConsent();
    expect(adultConsentRequired.value).toBe(true);

    acceptAdultConsent();
    expect(document.cookie).toContain("adultConsent=true");
    expect(adultConsentRequired.value).toBe(false);
  });

  it("keeps covered images out of the rendered page until consent", async () => {
    clearSession();
    setSharedSiteSettings({ content_warning: "Adults only" });
    refreshAdultConsent();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(VarletImage, {
      src: "https://example.test/image.png",
    });
    app.mount(host);

    expect(host.querySelector(".varlet-image-viewer")).toBeNull();
    acceptAdultConsent();
    await nextTick();
    expect(host.querySelector(".varlet-image-viewer")).not.toBeNull();

    app.unmount();
  });

  it("honors a consent cookie on return visits", () => {
    document.cookie = "adultConsent=true; Path=/; SameSite=Strict";
    refreshAdultConsent();
    clearSession();
    setSharedSiteSettings({ content_warning: "Adults only" });
    expect(adultConsentRequired.value).toBe(false);
  });

  it("uses a session cookie with the legacy path, SameSite, and HTTPS flags", () => {
    expect(buildAdultConsentCookie(false)).toBe(
      "adultConsent=true; Path=/; SameSite=Strict",
    );
    expect(buildAdultConsentCookie(true)).toBe(
      "adultConsent=true; Path=/; SameSite=Strict; Secure",
    );
  });
});
