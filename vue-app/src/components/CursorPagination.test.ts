import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import {
  _ButtonComponent as Button,
  _IconComponent as Icon,
  _ListComponent as List,
  _LoadingComponent as Loading,
  _SpaceComponent as Space,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import CursorPagination from "./CursorPagination.vue";
import { createLocalization } from "../services/localization";

const { session } = vi.hoisted(() => ({
  session: { user: null as unknown },
}));
vi.mock("../services/session", () => ({
  currentUser: {
    get value() {
      return session.user;
    },
  },
}));

type VarListElement = HTMLElement & {
  __vueParentComponent?: {
    emit: (event: string, ...args: unknown[]) => void;
    props: { loading: boolean; error: boolean };
  };
};

describe("cursor pagination", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    session.user = null;
  });

  async function mount(
    props: {
      previous?: string;
      next?: string;
      loading?: boolean;
      error?: string;
    },
    onChange: (cursor?: string, options?: { append: boolean }) => void,
    path = "/",
    onRetry?: () => void,
  ) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div />" } }],
    });
    await router.push(path);
    await router.isReady();
    const app = createApp(CursorPagination, {
      ...props,
      onChange,
      onRetry,
    });
    app.component("var-button", Button);
    app.component("var-icon", Icon);
    app.component("var-list", List);
    app.component("var-loading", Loading);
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

  it("emits manual page changes as replacements", async () => {
    const changes: [string | undefined, { append: boolean } | undefined][] = [];
    const { app, host, router } = await mount(
      { previous: "previous-cursor", next: "next-cursor" },
      (cursor, options) => changes.push([cursor, options]),
    );

    host.querySelectorAll<HTMLButtonElement>("button")[1]?.click();
    await nextTick();
    expect(changes).toEqual([["next-cursor", { append: false }]]);

    app.unmount();
    router.options.history.destroy();
  });

  it("disables every manual page control while loading", async () => {
    const changes: (string | undefined)[] = [];
    const directionControls = await mount(
      { previous: "previous-cursor", next: "next-cursor", loading: true },
      cursor => changes.push(cursor),
    );
    const directionButtons = Array.from(
      directionControls.host.querySelectorAll("button"),
    );
    expect(directionButtons).toHaveLength(2);
    for (const button of directionButtons) {
      expect(button.disabled).toBe(true);
      button.click();
    }
    directionControls.app.unmount();
    directionControls.router.options.history.destroy();

    const firstPageControls = await mount(
      { loading: true },
      cursor => changes.push(cursor),
      "/?cursor=page-2",
    );
    const firstPageButton = Array.from(
      firstPageControls.host.querySelectorAll("button"),
    ).find(button => button.textContent?.includes("First page"));
    expect(firstPageButton).toBeDefined();
    expect(firstPageButton?.disabled).toBe(true);
    firstPageButton?.click();
    await nextTick();
    expect(changes).toEqual([]);

    firstPageControls.app.unmount();
    firstPageControls.router.options.history.destroy();
  });

  it("shows an inline error with a retry action in manual mode", async () => {
    const changes: (string | undefined)[] = [];
    const retries: number[] = [];
    const { app, host, router } = await mount(
      { next: "next-cursor", error: "Page failed" },
      cursor => changes.push(cursor),
      "/",
      () => retries.push(1),
    );

    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Page failed",
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await nextTick();
    expect(retries).toHaveLength(1);
    expect(changes).toEqual([]);

    app.unmount();
    router.options.history.destroy();
  });

  it("passes the parent loading state to the infinite-scroll list and ignores duplicate triggers", async () => {
    session.user = {
      local_user_view: { local_user: { infinite_scroll_enabled: true } },
    };
    const changes: [string | undefined, { append: boolean } | undefined][] = [];
    const { app, host, router } = await mount(
      { next: "next-cursor", loading: true },
      (cursor, options) => changes.push([cursor, options]),
    );

    const list = () => host.querySelector<VarListElement>(".var-list");
    await vi.waitFor(() => expect(list()).not.toBeNull());
    expect(list()?.__vueParentComponent?.props.loading).toBe(true);

    list()?.__vueParentComponent?.emit("load");
    await nextTick();
    expect(changes).toEqual([]);

    app.unmount();
    router.options.history.destroy();
  });

  it("emits an append change from the infinite-scroll list and retries an inline error", async () => {
    session.user = {
      local_user_view: { local_user: { infinite_scroll_enabled: true } },
    };
    const changes: [string | undefined, { append: boolean } | undefined][] = [];
    const retries: number[] = [];
    const loading = ref(true);
    const error = ref("");
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div />" } }],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(
      defineComponent({
        setup: () => () =>
          h(CursorPagination, {
            next: "next-cursor",
            loading: loading.value,
            error: error.value,
            onChange: (
              cursor: string | undefined,
              options?: { append: boolean },
            ) => changes.push([cursor, options]),
            onRetry: () => retries.push(1),
          }),
      }),
    );
    app.component("var-button", Button);
    app.component("var-icon", Icon);
    app.component("var-list", List);
    app.component("var-loading", Loading);
    app.component("var-space", Space);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);

    const list = () => host.querySelector<VarListElement>(".var-list");
    await vi.waitFor(() => expect(list()).not.toBeNull());
    expect(list()?.__vueParentComponent?.props.loading).toBe(true);

    loading.value = false;
    await vi.waitFor(() =>
      expect(changes).toEqual([["next-cursor", { append: true }]]),
    );
    expect(list()?.__vueParentComponent?.props.loading).toBe(false);

    error.value = "Page failed";
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Page failed",
      ),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await nextTick();
    expect(retries).toHaveLength(1);

    app.unmount();
    router.options.history.destroy();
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
