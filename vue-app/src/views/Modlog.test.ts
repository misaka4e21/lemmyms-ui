import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import Modlog from "./Modlog.vue";
import { createLocalization } from "../services/localization";

describe("moderation log", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("identifies reversed actions and links available targets", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/modlog",
          component: Modlog,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                items: [
                  {
                    modlog: {
                      id: 4,
                      kind: "mod_remove_post",
                      is_revert: true,
                      published_at: "2026-01-01T00:00:00.000Z",
                      child_count: 0,
                    },
                    moderator: { name: "mod" },
                    target_person: {
                      id: 3,
                      name: "author",
                      display_name: "Author",
                    },
                    target_post: { id: 7, name: "Restored post" },
                  },
                ],
              },
            },
          },
        },
        { path: "/post/:post_id", component: { template: "<div />" } },
        { path: "/u/:username", component: { template: "<div />" } },
      ],
    });
    await router.push("/modlog");
    const app = createApp(Modlog);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(host.textContent).toContain("This action was reversed");
    expect(host.querySelector('a[href="/u/author"]')?.textContent).toContain(
      "Author",
    );
    expect(
      Array.from(
        host.querySelectorAll<HTMLAnchorElement>('a[href="/post/7"]'),
      ).some(link => link.textContent?.includes("Restored post")),
    ).toBe(true);
    app.unmount();
    router.options.history.destroy();
  });

  it("filters and labels community ban actions", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/modlog",
          component: Modlog,
          meta: {
            routeData: {
              params: {},
              query: {},
              data: {
                items: [
                  {
                    modlog: {
                      id: 8,
                      kind: "admin_ban_community",
                      is_revert: true,
                      published_at: "2026-01-02T00:00:00.000Z",
                      child_count: 0,
                      reason: "spam",
                    },
                    moderator: { name: "admin" },
                    target_community: {
                      id: 9,
                      name: "remote",
                      title: "Remote Community",
                    },
                  },
                ],
              },
            },
          },
        },
        { path: "/c/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/modlog?actionType=all");
    const app = createApp(Modlog);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    expect(host.textContent).toContain("Ban community");
    expect(host.textContent).toContain("This action was reversed");
    (
      host.querySelector(".localized-select") as
        | (HTMLElement & {
            __vueParentComponent?: {
              emit: (event: string, value: unknown) => void;
            };
          })
        | null
    )?.__vueParentComponent?.emit("update:modelValue", "admin_ban_community");
    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.actionType).toBe(
        "admin_ban_community",
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
