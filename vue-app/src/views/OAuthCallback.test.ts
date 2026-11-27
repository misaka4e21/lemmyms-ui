import { afterEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import OAuthCallback from "./OAuthCallback.vue";
import { createLocalization } from "../services/localization";

describe("OAuth callback", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    window.localStorage.clear();
  });

  it("rejects a callback without matching stored state", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/oauth/callback", component: OAuthCallback },
        { path: "/login", component: { template: "<div />" } },
      ],
    });
    await router.push("/oauth/callback?code=oauth-code&state=unexpected");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(OAuthCallback);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    await nextTick();

    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Login authorization failed.",
    );
    expect(window.localStorage.getItem("oauth_state")).toBeNull();
    app.unmount();
    router.options.history.destroy();
  });
});
