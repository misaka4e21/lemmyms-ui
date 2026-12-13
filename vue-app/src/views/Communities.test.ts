import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import Communities from "./Communities.vue";
import { createLocalization } from "../services/localization";

const data = {
  communities: {
    items: [
      {
        community: {
          id: 8,
          name: "news",
          title: "News",
          subscribers: 12,
          users_active_month: 20,
          posts: 5,
          comments: 7,
          visibility: "public",
          summary: "News summary",
          icon: "https://example.test/icon.png",
        },
        community_actions: {},
      },
    ],
    prev_page: undefined,
    next_page: undefined,
  },
  site: {
    site_view: {
      site: { name: "Example", summary: "Example site" },
      local_site: {
        federation_enabled: true,
        community_creation_admin_only: false,
      },
    },
  },
  myUser: {
    local_user_view: {
      person: { id: 1, name: "alice" },
      local_user: { admin: false },
    },
    follows: [],
    moderates: [],
  },
};

describe("community directory", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders the directory toolbar, community card, and rail", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/communities",
          component: Communities,
          meta: { routeData: { params: {}, query: {}, data } },
        },
        { path: "/create_community", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
        { path: "/search", component: { template: "<div />" } },
        { path: "/site", component: { template: "<div />" } },
      ],
    });
    await router.push("/communities");
    await router.isReady();
    const app = createApp(Communities);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector(".directory-page")).not.toBeNull();
    expect(host.querySelector(".directory-toolbar")).not.toBeNull();
    expect(host.querySelector(".directory-grid")).not.toBeNull();
    expect(host.textContent).toContain("News");
    expect(host.textContent).toContain("20");
    expect(host.textContent).toContain("Public");
    expect(host.querySelector('a[href="/c/news"]')).not.toBeNull();
    expect(host.textContent).toContain("Create community");

    app.unmount();
    router.options.history.destroy();
  });
});
