import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { _ButtonComponent as Button } from "@varlet/ui";

import CommunityFollowButton from "./CommunityFollowButton.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import {
  clearSession,
  loadCurrentUser,
  validateSession,
} from "../services/session";

const mountedApps: Array<ReturnType<typeof createApp>> = [];
const routers: ReturnType<typeof createRouter>[] = [];

afterEach(() => {
  mountedApps.splice(0).forEach(app => app.unmount());
  routers.splice(0).forEach(router => router.options.history.destroy());
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearSession();
});

async function mountFollowButton(
  options: {
    join_policy?: string;
    follow_state?: string;
    signedOut?: boolean;
  } = {},
) {
  const localization = await createLocalization("en");
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/c/example", component: { template: "<div />" } },
      { path: "/login", component: { template: "<div />" }, name: "login" },
    ],
  });
  routers.push(router);
  await router.push("/c/example?sort=new");
  await router.isReady();

  const host = document.createElement("div");
  document.body.append(host);
  if (!options.signedOut) {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 200 })),
    );
    await validateSession();
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          person: { id: 1, name: "alice" },
          local_user: { admin: false },
        },
        moderates: [],
      },
    } as never);
    await loadCurrentUser();
  }
  const app = createApp(CommunityFollowButton, {
    community: {
      community: { id: 42, join_policy: options.join_policy },
      community_actions: {
        follow_state: options.follow_state ?? "not_following",
      },
    },
  } as never);
  app.component("var-button", Button);
  app.provide("i18n", localization);
  app.use(router).mount(host);
  mountedApps.push(app);
  return { host, router };
}

describe("community follow permissions", () => {
  it("subscribes when the session cookie is valid", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 200 })),
    );
    const follow = vi.spyOn(lemmyApi, "followCommunity").mockResolvedValue({
      state: "success",
      data: {
        community_view: { community_actions: { follow_state: "accepted" } },
      },
    } as never);
    const { host } = await mountFollowButton();

    host.querySelector("button")?.click();
    await vi.waitFor(() =>
      expect(follow).toHaveBeenCalledWith({ community_id: 42, follow: true }),
    );
    await nextTick();
    expect(host.textContent).toContain("Unsubscribe");
  });

  it("offers remote follow to signed-out visitors", async () => {
    clearSession();
    const follow = vi.spyOn(lemmyApi, "followCommunity");
    const { host } = await mountFollowButton({ signedOut: true });

    host.querySelector("button")?.click();
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("remote instance"),
    );
    expect(follow).not.toHaveBeenCalled();
  });

  it("disables joining when self-service joining is closed", async () => {
    const { host } = await mountFollowButton({ join_policy: "closed" });
    const button = host.querySelector<HTMLButtonElement>("button");
    expect(button?.disabled).toBe(true);
    expect(button?.textContent).toContain("Self-service closed");
  });

  it("shows the pending state after an approval request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 200 })),
    );
    vi.spyOn(lemmyApi, "followCommunity").mockResolvedValue({
      state: "success",
      data: {
        community_view: { community_actions: { follow_state: "pending" } },
      },
    } as never);
    const { host } = await mountFollowButton({ join_policy: "approval" });
    host.querySelector("button")?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Pending"));
  });

  it("lets an accepted member leave a closed community", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 200 })),
    );
    const follow = vi.spyOn(lemmyApi, "followCommunity").mockResolvedValue({
      state: "success",
      data: { community_view: { community_actions: {} } },
    } as never);
    const { host } = await mountFollowButton({
      join_policy: "closed",
      follow_state: "accepted",
    });
    const button = host.querySelector<HTMLButtonElement>("button");
    expect(button?.disabled).toBe(false);
    expect(button?.textContent).toContain("Unsubscribe");
    button?.click();
    await vi.waitFor(() =>
      expect(follow).toHaveBeenCalledWith({ community_id: 42, follow: false }),
    );
  });
});
