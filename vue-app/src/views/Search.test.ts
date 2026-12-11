import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import Search from "./Search.vue";
import { createLocalization } from "../services/localization";

describe("search toolbar", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("restores the query and updates the URL on submit", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/search",
          component: Search,
          meta: { routeData: { data: { searchTerm: "hello" } } },
        },
      ],
    });
    await router.push("/search?q=hello&type=posts");
    await router.isReady();

    const app = createApp(Search);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.querySelector(".search-toolbar")).not.toBeNull();
    const input = host.querySelector<HTMLInputElement>("input");
    expect(input?.value).toBe("hello");

    if (input) {
      input.value = "world";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.q).toBe("world"),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
