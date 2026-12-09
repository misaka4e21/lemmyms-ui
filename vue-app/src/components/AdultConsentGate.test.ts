import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _PopupComponent as Popup,
} from "@varlet/ui";

import AdultConsentGate from "./AdultConsentGate.vue";
import { acceptAdultConsent } from "../services/consent";
import { createLocalization } from "../services/localization";
import { sharedSiteSettings } from "../services/site";

vi.mock("../services/consent", async importOriginal => {
  const actual = await importOriginal<typeof import("../services/consent")>();
  return { ...actual, acceptAdultConsent: vi.fn() };
});

describe("adult consent gate", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    sharedSiteSettings.value = undefined;
    vi.clearAllMocks();
  });

  it("uses the Varlet popup and card and keeps keyboard focus inside", async () => {
    sharedSiteSettings.value = {
      content_warning: "This site contains **adult content**.",
    } as never;
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div>Home</div>" } }],
    });
    await router.push("/");
    await router.isReady();
    const back = vi.spyOn(router, "back").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(AdultConsentGate);
    app.component("var-popup", Popup);
    app.component("var-card", Card);
    app.component("var-button", Button);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    await nextTick();
    await nextTick();

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    const buttons = dialog?.querySelectorAll<HTMLButtonElement>("button");
    expect(dialog).not.toBeNull();
    expect(document.body.querySelector(".var-card")).not.toBeNull();
    expect(buttons).toHaveLength(2);
    expect(document.activeElement).toBe(buttons?.[0]);

    buttons?.[1].focus();
    buttons?.[1].dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true }),
    );
    expect(document.activeElement).toBe(buttons?.[0]);

    buttons?.[1].click();
    expect(back).toHaveBeenCalledOnce();
    buttons?.[0].click();
    expect(acceptAdultConsent).toHaveBeenCalledOnce();

    app.unmount();
    router.options.history.destroy();
  });
});
