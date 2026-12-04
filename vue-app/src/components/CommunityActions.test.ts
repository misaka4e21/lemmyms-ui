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

  it("blocks a community and updates the control from the response", async () => {
    loginAs(false);
    const block = vi.spyOn(lemmyApi, "blockCommunity").mockResolvedValue(
      success({
        community_view: { community_actions: { blocked_at: "2026-01-01" } },
      }),
    );
    const { app, host, router } = await mount();
    const button = Array.from(host.querySelectorAll("button")).find(item =>
      item.textContent?.includes("Block community"),
    );
    expect(button).toBeDefined();
    button?.click();
    await vi.waitFor(() =>
      expect(block).toHaveBeenCalledWith({ community_id: 8, block: true }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Unblock community"),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("lets administrators remove a community with a reason", async () => {
    loginAs(true);
    const remove = vi
      .spyOn(lemmyApi, "removeCommunity")
      .mockResolvedValue(
        success({ community_view: { community: { removed: true } } }),
      );
    const { app, host, router } = await mount();
    const button = Array.from(host.querySelectorAll("button")).find(
      item => item.textContent?.trim() === "Remove",
    );
    button?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('input[aria-label="Reason"]')).not.toBeNull(),
    );
    const input = host.querySelector<HTMLInputElement>(
      'input[aria-label="Reason"]',
    )!;
    input.value = "Spam";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input
      .closest("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(remove).toHaveBeenCalledWith({
        community_id: 8,
        removed: true,
        reason: "Spam",
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Restore"));
    app.unmount();
    router.options.history.destroy();
    community.community.removed = false;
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
