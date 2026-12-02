import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";

import NotificationSettings from "./NotificationSettings.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("notification settings", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  async function mount(kind: "community" | "post", initialMode: string) {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(NotificationSettings, { kind, id: 21, initialMode });
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    return { app, host };
  }

  it("loads and saves current post notification settings, preserving state on failure", async () => {
    const edit = vi
      .spyOn(lemmyApi, "editPostNotifications")
      .mockResolvedValueOnce(success({ success: true }))
      .mockResolvedValue({
        state: "failed",
        err: new Error("Notification update denied"),
      } as never);
    const { app, host } = await mount("post", "all_comments");
    const select = host.querySelector<HTMLSelectElement>("select")!;
    expect(select.value).toBe("all_comments");
    select.value = "mute";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith({ post_id: 21, mode: "mute" }),
    );
    await vi.waitFor(() => expect(select.value).toBe("mute"));

    select.value = "all_comments";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Notification update denied",
      ),
    );
    expect(edit).toHaveBeenLastCalledWith({
      post_id: 21,
      mode: "all_comments",
    });
    expect(select.value).toBe("mute");
    app.unmount();
  });

  it("uses the existing community preference and sends community updates", async () => {
    const edit = vi
      .spyOn(lemmyApi, "editCommunityNotifications")
      .mockResolvedValue(success({ success: true }));
    const { app, host } = await mount("community", "all_posts");
    const select = host.querySelector<HTMLSelectElement>("select")!;
    expect(select.value).toBe("all_posts");
    select.value = "replies_and_mentions";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith({
        community_id: 21,
        mode: "replies_and_mentions",
      }),
    );
    await vi.waitFor(() => expect(select.value).toBe("replies_and_mentions"));
    app.unmount();
  });
});
