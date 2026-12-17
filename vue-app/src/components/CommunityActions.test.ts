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
import { setCommunityBan } from "../services/adminCommunities";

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
vi.mock("../services/adminCommunities", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../services/adminCommunities")>();
  return { ...actual, setCommunityBan: vi.fn() };
});

const community = {
  community: {
    id: 8,
    name: "test-community",
    origin_local_site_id: 1,
    local: true,
  },
} as unknown as CommunityView;
const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("community report and purge actions", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    dialog.mockReset().mockResolvedValue("confirm");
    vi.restoreAllMocks();
    vi.mocked(setCommunityBan).mockReset();
    session.user = null;
  });

  async function mount(
    options: { community?: CommunityView; localSiteId?: number | null } = {},
  ) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
        { path: "/admin", component: { template: "<div />" } },
      ],
    });
    await router.push("/c/test-community");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CommunityActions, {
      community: options.community ?? community,
      localSiteId:
        options.localSiteId === null ? undefined : (options.localSiteId ?? 1),
    });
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
    expect(host.textContent).not.toContain("Ban community");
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
    expect(host.textContent).not.toContain("Ban community");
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

  it("shows Ban community only for non-owned communities and restricts Purge to owned communities", async () => {
    loginAs(true);
    const cases = [
      {
        name: "owned",
        community,
        localSiteId: 1,
        ban: false,
        purge: true,
      },
      {
        name: "other-site",
        community: {
          ...community,
          community: {
            ...community.community,
            origin_local_site_id: 2,
          },
        } as unknown as CommunityView,
        localSiteId: 1,
        ban: true,
        purge: false,
      },
      {
        name: "remote",
        community: {
          ...community,
          community: {
            ...community.community,
            origin_local_site_id: undefined,
            local: false,
          },
        } as unknown as CommunityView,
        localSiteId: 1,
        ban: true,
        purge: false,
      },
      {
        name: "missing-origin",
        community: {
          ...community,
          community: {
            ...community.community,
            origin_local_site_id: undefined,
            local: true,
          },
        } as unknown as CommunityView,
        localSiteId: 1,
        ban: false,
        purge: false,
      },
      {
        name: "missing-site",
        community,
        localSiteId: null,
        ban: false,
        purge: false,
      },
    ];
    for (const testCase of cases) {
      const { app, host, router } = await mount({
        community: testCase.community,
        localSiteId: testCase.localSiteId,
      });
      const buttonTexts = Array.from(host.querySelectorAll("button")).map(
        button => button.textContent?.trim(),
      );
      expect(
        buttonTexts.includes("Ban community"),
        `${testCase.name} Ban community`,
      ).toBe(testCase.ban);
      expect(
        buttonTexts.includes("Purge community"),
        `${testCase.name} Purge community`,
      ).toBe(testCase.purge);
      app.unmount();
      host.remove();
      router.options.history.destroy();
    }
  });

  it("submits a reasoned site-local ban and opens the banned admin view", async () => {
    loginAs(true);
    vi.mocked(setCommunityBan).mockResolvedValue({
      community: { id: 8, name: "test-community" },
      banned: true,
    } as never);
    const remoteCommunity = {
      ...community,
      community: {
        ...community.community,
        origin_local_site_id: undefined,
        local: false,
      },
    } as unknown as CommunityView;
    const { app, host, router } = await mount({ community: remoteCommunity });
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Ban community")
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('input[aria-label="Reason"]')).not.toBeNull(),
    );
    const input = host.querySelector<HTMLInputElement>(
      'input[aria-label="Reason"]',
    )!;
    input
      .closest("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(setCommunityBan).not.toHaveBeenCalled();

    input.value = "  spam  ";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input
      .closest("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(setCommunityBan).toHaveBeenCalledWith({
        community_id: 8,
        banned: true,
        reason: "spam",
      }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe("/admin"),
    );
    expect(router.currentRoute.value.query).toMatchObject({
      tab: "communities",
      view: "banned",
    });

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the community view open and shows the backend error when a ban fails", async () => {
    loginAs(true);
    vi.mocked(setCommunityBan).mockRejectedValue(new Error("Ban rejected"));
    const remoteCommunity = {
      ...community,
      community: {
        ...community.community,
        origin_local_site_id: 2,
      },
    } as unknown as CommunityView;
    const { app, host, router } = await mount({
      community: remoteCommunity,
      localSiteId: 1,
    });
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Ban community")
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('input[aria-label="Reason"]')).not.toBeNull(),
    );
    const input = host.querySelector<HTMLInputElement>(
      'input[aria-label="Reason"]',
    )!;
    input.value = "spam";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input
      .closest("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Ban rejected",
      ),
    );
    expect(router.currentRoute.value.path).toBe("/c/test-community");

    app.unmount();
    router.options.history.destroy();
  });
});
