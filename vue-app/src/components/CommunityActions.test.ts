import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _InputComponent as Input,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";
import type { CommunityView } from "lemmy-js-client";

import CommunityActions from "./CommunityActions.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const { dialog, session } = vi.hoisted(() => ({
  dialog: vi.fn().mockResolvedValue("confirm"),
  session: { user: null as unknown },
}));
vi.mock("@varlet/ui", async importOriginal => {
  const actual = await importOriginal<typeof import("@varlet/ui")>();
  return { ...actual, Dialog: Object.assign(dialog, { install: vi.fn() }) };
});
vi.mock("../services/session", () => ({
  currentUser: {
    get value() {
      return session.user;
    },
  },
  clearSession: vi.fn(),
}));

const community = {
  community: { id: 8, name: "test-community" },
} as unknown as CommunityView;
const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("community report and purge actions", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    dialog.mockReset().mockResolvedValue("confirm");
    vi.restoreAllMocks();
    session.user = null;
  });

  async function mount() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/c/test-community");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CommunityActions, { community });
    app.component("var-button", Button);
    app.component("var-input", Input);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  function loginAs(admin: boolean) {
    session.user = {
      local_user_view: {
        person: { id: 11, name: "reporter" },
        local_user: { id: 11, admin },
      },
    };
  }

  it("allows reporting for signed-in users and hides purge for non-admins", async () => {
    loginAs(false);
    const report = vi
      .spyOn(lemmyApi, "createCommunityReport")
      .mockResolvedValue({
        state: "failed",
        err: new Error("Report denied"),
      } as never);
    const { app, host, router } = await mount();
    expect(host.textContent).not.toContain("Purge community");
    host
      .querySelector<HTMLButtonElement>('button[aria-label="Report community"]')
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('input[aria-label="Reason"]')).not.toBeNull(),
    );
    const reason = host.querySelector<HTMLInputElement>(
      'input[aria-label="Reason"]',
    )!;
    reason.value = "Spam";
    reason.dispatchEvent(new Event("input", { bubbles: true }));
    reason.dispatchEvent(new Event("change", { bubbles: true }));
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(report).toHaveBeenCalledWith({ community_id: 8, reason: "Spam" }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Report denied",
      ),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("confirms admin purge and redirects after success", async () => {
    loginAs(true);
    const purge = vi
      .spyOn(lemmyApi, "purgeCommunity")
      .mockResolvedValue(success({ success: true }));
    const { app, host, router } = await mount();
    host
      .querySelector<HTMLButtonElement>('button[aria-label="Purge community"]')
      ?.click();
    await vi.waitFor(() =>
      expect(
        host.querySelector('input[aria-label="Purge reason"]'),
      ).not.toBeNull(),
    );
    const reason = host.querySelector<HTMLInputElement>(
      'input[aria-label="Purge reason"]',
    )!;
    reason.value = "Illegal material";
    reason.dispatchEvent(new Event("input", { bubbles: true }));
    reason.dispatchEvent(new Event("change", { bubbles: true }));
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(purge).toHaveBeenCalledWith({
        community_id: 8,
        reason: "Illegal material",
      }),
    );
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe("/"));
    expect(dialog).toHaveBeenCalledOnce();
    app.unmount();
    router.options.history.destroy();
  });
});
