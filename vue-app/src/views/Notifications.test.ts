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

import Notifications from "./Notifications.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("notifications", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("marks an unread reply as read and refreshes the inbox", async () => {
    const markRead = vi
      .spyOn(lemmyApi, "markNotificationAsRead")
      .mockResolvedValue(success({ success: true }));
    const unread = vi
      .spyOn(lemmyApi, "getUnreadCounts")
      .mockResolvedValue(success({ notification_count: 0 }));
    const item = {
      notification: {
        id: 31,
        recipient_id: 4,
        comment_id: 12,
        read: false,
        published_at: "2026-01-01T00:00:00Z",
        kind: "reply",
        post_id: 3,
        creator_id: 5,
      },
      data: {
        type_: "comment",
        comment: { id: 12, content: "A reply", score: 1 },
        post: { id: 3, name: "A discussion" },
        community: { id: 2, name: "news", title: "News" },
        creator: { id: 5, name: "bob", display_name: "Bob" },
      },
    };
    const routeData = {
      data: {
        items: [item],
        myUser: {
          my_feed_token: "feed-token",
          local_user_view: {
            local_user: { id: 4 },
            person: { id: 4, name: "alice" },
          },
        },
        site: {},
      },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/notifications",
          component: Notifications,
          meta: { routeData },
        } as never,
        { path: "/post/:id/:commentId?", component: { template: "<div />" } },
      ],
    });
    await router.push("/notifications");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(Notifications);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    expect(host.querySelector("a.rss-link")?.getAttribute("href")).toBe(
      "/feeds/notifications/feed-token.xml",
    );
    const markButton = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        button.textContent?.includes("Mark as read"),
      );
    await vi.waitFor(() => expect(markButton()).toBeDefined());
    markButton()?.click();
    await vi.waitFor(() =>
      expect(markRead).toHaveBeenCalledWith({
        notification_id: 31,
        read: true,
      }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.refresh).toBeDefined(),
    );
    await vi.waitFor(() => expect(unread).toHaveBeenCalled());

    app.unmount();
    router.options.history.destroy();
  });
});
