import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { _ButtonComponent as Button, _CardComponent as Card } from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import PendingFollows from "./PendingFollows.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

describe("pending community follows", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("approves a pending follow request and updates its visible state", async () => {
    const approve = vi
      .spyOn(lemmyApi, "approveCommunityPendingFollow")
      .mockResolvedValue({ state: "success", data: {} } as never);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/pending_follows",
          component: PendingFollows,
          meta: {
            routeData: {
              data: {
                items: [
                  {
                    community: { id: 3, name: "garden", title: "Garden" },
                    person: {
                      id: 6,
                      name: "reader",
                      ap_id: "https://example.org/u/reader",
                    },
                    follow_state: "pending",
                    is_new_instance: false,
                  },
                ],
              },
            },
          },
        },
      ] as never,
    });
    await router.push("/pending_follows");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(PendingFollows);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    const button = Array.from(host.querySelectorAll("button")).find(item =>
      item.textContent?.includes("Approve"),
    );
    button?.click();
    await vi.waitFor(() =>
      expect(approve).toHaveBeenCalledWith({
        community_id: 3,
        follower_id: 6,
        approve: true,
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("No pending follow requests."),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
