import { afterEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _IconComponent as Icon,
  _SpaceComponent as Space,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import CursorPagination from "./CursorPagination.vue";
import { createLocalization } from "../services/localization";

describe("cursor pagination", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  async function mount(
    props: { previous?: string; next?: string },
    onChange: (cursor?: string) => void,
    path = "/",
  ) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div />" } }],
    });
    await router.push(path);
    await router.isReady();
    const app = createApp(CursorPagination, { ...props, onChange });
    app.component("var-button", Button);
    app.component("var-icon", Icon);
    app.component("var-space", Space);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    return { app, host, router };
  }

  it("uses cursor-backed previous and next controls without inventing page totals", async () => {
    const cursors: (string | undefined)[] = [];
    const { app, host } = await mount(
      { previous: "previous-cursor", next: "next-cursor" },
      cursor => cursors.push(cursor),
    );

    const buttons = host.querySelectorAll("button");
    expect(buttons).toHaveLength(2);
    expect(buttons[0].textContent?.trim()).toBe("");
    expect(buttons[1].textContent?.trim()).toBe("");
    expect(buttons[0].getAttribute("aria-label")).toBeTruthy();
    expect(buttons[1].getAttribute("aria-label")).toBeTruthy();
    expect(host.textContent).not.toMatch(/\b\d+\s*\/\s*\d+\b/);

    buttons[0].click();
    buttons[1].click();
    await nextTick();

    expect(cursors).toEqual(["previous-cursor", "next-cursor"]);
    app.unmount();
  });

  it("disables a direction when the backend has no cursor for it", async () => {
    const cursors: (string | undefined)[] = [];
    const { app, host } = await mount({ next: "next-cursor" }, cursor =>
      cursors.push(cursor),
    );

    const buttons = host.querySelectorAll("button");
    expect(buttons).toHaveLength(2);
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(false);

    buttons[0].click();
    buttons[1].click();
    await nextTick();

    expect(cursors).toEqual(["next-cursor"]);
    app.unmount();
  });

  it("offers a return to the first page when no direction cursor is available", async () => {
    const cursors: (string | undefined)[] = [];
    const { app, host, router } = await mount(
      {},
      cursor => cursors.push(cursor),
      "/?cursor=page-2",
    );

    const firstPage = Array.from(host.querySelectorAll("button")).find(button =>
      button.textContent?.includes("First page"),
    );
    expect(firstPage).not.toBeUndefined();
    firstPage?.click();
    await nextTick();
    expect(cursors).toEqual([undefined]);

    app.unmount();
    router.options.history.destroy();
  });
});
