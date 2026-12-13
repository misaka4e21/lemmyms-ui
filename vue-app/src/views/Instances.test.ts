import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import Instances from "./Instances.vue";
import { createLocalization } from "../services/localization";

const data = {
  items: [
    {
      instance: {
        id: 2,
        domain: "lemmy.example",
        software: "lemmy",
        version: "0.19.12",
        updated_at: "2026-01-01T00:00:00Z",
      },
      site: { name: "Example instance" },
      blocked: false,
      allowed: true,
    },
  ],
  prev_page: undefined,
  next_page: undefined,
};

describe("instance directory", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders the status toolbar and instance rows", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/instances",
          component: Instances,
          meta: { routeData: { params: {}, query: {}, data } },
        },
        { path: "/site", component: { template: "<div />" } },
        { path: "/communities", component: { template: "<div />" } },
        { path: "/search", component: { template: "<div />" } },
      ],
    });
    await router.push("/instances");
    await router.isReady();
    const app = createApp(Instances);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector(".directory-page")).not.toBeNull();
    expect(host.querySelector(".directory-toolbar")).not.toBeNull();
    expect(host.querySelector(".instance-list")).not.toBeNull();
    expect(host.textContent).toContain("lemmy.example");
    expect(host.textContent).toContain("Example instance");
    expect(host.textContent).toContain("Allowed");
    expect(host.textContent).toContain("lemmy");
    expect(host.textContent).toContain("0.19.12");
    expect(
      host.querySelector('a[href="https://lemmy.example"]'),
    ).not.toBeNull();

    app.unmount();
    router.options.history.destroy();
  });
});
