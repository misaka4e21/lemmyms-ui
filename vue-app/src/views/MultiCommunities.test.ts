import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import MultiCommunities from "./MultiCommunities.vue";
import { createLocalization } from "../services/localization";

const data = {
  multiCommunities: {
    items: [
      {
        multi: {
          id: 3,
          name: "topics",
          title: "Topics",
          communities: 4,
          subscribers: 10,
          summary: "Topic collection",
        },
        owner: { id: 1, name: "alice", display_name: "Alice" },
      },
    ],
    prev_page: undefined,
    next_page: undefined,
  },
  myUser: {
    local_user_view: {
      person: { id: 1, name: "alice" },
      local_user: { admin: false },
    },
    multi_community_follows: [],
  },
  site: {
    site_view: {
      site: { name: "Example", summary: "Example site" },
      local_site: { federation_enabled: true },
    },
  },
};

describe("multi-community directory", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders the directory toolbar, multi-community card, and rail", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/multi_communities",
          component: MultiCommunities,
          meta: { routeData: { params: {}, query: {}, data } },
        },
        {
          path: "/create_multi_community",
          component: { template: "<div />" },
        },
        { path: "/m/:name", component: { template: "<div />" } },
        { path: "/search", component: { template: "<div />" } },
        { path: "/site", component: { template: "<div />" } },
      ],
    });
    await router.push("/multi_communities");
    await router.isReady();
    const app = createApp(MultiCommunities);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector(".directory-page")).not.toBeNull();
    expect(host.querySelector(".directory-toolbar")).not.toBeNull();
    expect(host.querySelector(".directory-grid")).not.toBeNull();
    expect(host.textContent).toContain("Topics");
    expect(host.querySelector('a[href="/m/topics"]')).not.toBeNull();
    expect(host.textContent).toContain("Create multi-community");

    app.unmount();
    router.options.history.destroy();
  });
});
