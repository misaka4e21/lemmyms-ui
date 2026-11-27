import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { _ButtonComponent as Button } from "@varlet/ui";

import CommunityFollowButton from "./CommunityFollowButton.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const mountedApps: Array<ReturnType<typeof createApp>> = [];
const routers: ReturnType<typeof createRouter>[] = [];

afterEach(() => {
  mountedApps.splice(0).forEach(app => app.unmount());
  routers.splice(0).forEach(router => router.options.history.destroy());
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mountFollowButton() {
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
  const app = createApp(CommunityFollowButton, {
    community: {
      community: { id: 42 },
      community_actions: { follow_state: "not_following" },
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

  it("keeps the community URL as the login return path for signed-out users", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 401 })),
    );
    const follow = vi.spyOn(lemmyApi, "followCommunity");
    const { host, router } = await mountFollowButton();

    host.querySelector("button")?.click();
    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe("login"),
    );
    expect(router.currentRoute.value.query.prev).toBe("/c/example?sort=new");
    expect(follow).not.toHaveBeenCalled();
  });
});
