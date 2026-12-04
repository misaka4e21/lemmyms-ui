import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import MultiCommunity from "./MultiCommunity.vue";
import { createLocalization } from "../services/localization";
import { currentRouteState } from "../router";

describe("multi-community information", () => {
  afterEach(() => {
    currentRouteState.value = undefined;
    document.body.innerHTML = "";
  });
  it("shows the creator, deletion state and subscriber counts", async () => {
    const data = {
      multiCommunity: {
        multi_community_view: {
          multi: {
            id: 2,
            name: "news",
            title: "News",
            deleted: true,
            communities: 4,
            subscribers: 11,
            subscribers_local: 3,
          },
          owner: {
            id: 8,
            name: "alice",
            local: false,
            ap_id: "https://remote.test/u/alice",
          },
        },
        communities: [],
      },
      posts: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/m/:name",
          component: MultiCommunity,
          meta: { routeData: { data } },
        },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/m/news");
    await router.isReady();
    const app = createApp(MultiCommunity);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(
      host.querySelector('a[href="/u/alice%40remote.test"]'),
    ).not.toBeNull();
    expect(host.textContent).toContain("11");
    expect(host.textContent?.toLowerCase()).toContain("deleted");
    app.unmount();
    router.options.history.destroy();
  });
});
