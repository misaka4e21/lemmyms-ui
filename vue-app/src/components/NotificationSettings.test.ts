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

  async function choose(host: HTMLElement, label: string) {
    host.querySelector<HTMLElement>(".var-select")!.click();
    await vi.waitFor(() => {
      const option = Array.from(
        document.querySelectorAll<HTMLElement>(".var-option"),
      ).find(item => item.textContent?.trim() === label);
      expect(option).toBeDefined();
      option!.click();
    });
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
    expect(host.textContent).toContain("All comments");
    await choose(host, "Mute");
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith({ post_id: 21, mode: "mute" }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Mute"));

    await choose(host, "All comments");
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Notification update denied",
      ),
    );
    expect(edit).toHaveBeenLastCalledWith({
      post_id: 21,
      mode: "all_comments",
    });
    expect(host.textContent).toContain("Mute");
    app.unmount();
  });

  it("uses the existing community preference and sends community updates", async () => {
    const edit = vi
      .spyOn(lemmyApi, "editCommunityNotifications")
      .mockResolvedValue(success({ success: true }));
    const { app, host } = await mount("community", "all_posts");
    expect(host.textContent).toContain("All posts");
    await choose(host, "Replies and mentions (default)");
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith({
        community_id: 21,
        mode: "replies_and_mentions",
      }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Replies and mentions (default)"),
    );
    app.unmount();
  });
});
