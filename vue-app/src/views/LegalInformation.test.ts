import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import type { GetSiteResponse } from "lemmy-js-client";

import LegalInformation from "./LegalInformation.vue";
import { createLocalization } from "../services/localization";
import { navigationPending } from "../router";

const site = (legal_information: string): GetSiteResponse =>
  ({ site_view: { local_site: { legal_information } } }) as GetSiteResponse;

describe("legal information route", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    navigationPending.value = false;
  });

  async function mount(data?: GetSiteResponse, loadError?: string) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/legal",
          component: LegalInformation,
          meta: {
            routeData: { params: {}, query: {}, data },
            loadError,
          } as never,
        },
      ],
    });
    await router.push("/legal");
    await router.isReady();
    const app = createApp(LegalInformation);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    return { app, host, router };
  }

  it("loads legal information directly and renders sanitized Markdown", async () => {
    const { app, host, router } = await mount(
      site("Terms **apply**. <script>alert('unsafe')</script>"),
    );
    expect(router.currentRoute.value.path).toBe("/legal");
    expect(host.querySelector("h1")?.textContent).toBe("Legal information");
    expect(host.querySelector("strong")?.textContent).toBe("apply");
    expect(host.querySelector("script")).toBeNull();
    expect(host.textContent).not.toContain("alert('unsafe')");
    app.unmount();
    router.options.history.destroy();
  });

  it("shows loading and empty-content states", async () => {
    navigationPending.value = true;
    const pending = await mount();
    expect(
      pending.host.querySelector('[role="status"]')?.textContent,
    ).toContain("Loading legal information");
    pending.app.unmount();
    pending.router.options.history.destroy();
    navigationPending.value = false;

    const empty = await mount(site("   "));
    expect(empty.host.textContent).toContain(
      "No legal information has been provided.",
    );
    empty.app.unmount();
    empty.router.options.history.destroy();
  });

  it("shows site loading failures", async () => {
    const { app, host, router } = await mount(undefined, "Site is unavailable");
    expect(host.querySelector('[role="alert"]')?.textContent).toBe(
      "Site is unavailable",
    );
    app.unmount();
    router.options.history.destroy();
  });
});
