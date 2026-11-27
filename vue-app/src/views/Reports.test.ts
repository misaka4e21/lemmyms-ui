import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import Reports from "./Reports.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

describe("moderation reports", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("removes and restores reported posts for an authorized moderator", async () => {
    const removePost = vi
      .spyOn(lemmyApi, "removePost")
      .mockResolvedValueOnce({
        state: "failed",
        err: new Error("forbidden"),
      } as never)
      .mockResolvedValue({ state: "success", data: {} } as never);
    const banFromCommunity = vi
      .spyOn(lemmyApi, "banFromCommunity")
      .mockResolvedValue({ state: "success", data: {} } as never);
    const banPerson = vi
      .spyOn(lemmyApi, "banPerson")
      .mockResolvedValue({ state: "success", data: {} } as never);
    const resolvePostReport = vi
      .spyOn(lemmyApi, "resolvePostReport")
      .mockResolvedValue({ state: "success", data: {} } as never);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/reports",
          component: Reports,
          meta: {
            routeData: {
              data: {
                items: [
                  {
                    type_: "post",
                    post_report: {
                      id: 12,
                      reason: "Spam",
                      resolved: false,
                      published_at: "2026-01-01T00:00:00.000Z",
                    },
                    post: { id: 31, name: "A reported post", removed: false },
                    community: { id: 4, name: "garden", title: "Garden" },
                    creator: { name: "reporter" },
                    post_creator: { id: 80, name: "author" },
                  },
                ],
                myUser: {
                  local_user_view: { local_user: { admin: true } },
                  moderates: [],
                },
              },
            },
          },
        },
        { path: "/post/:postId", component: { template: "<div />" } },
      ] as never,
    });
    await router.push("/reports");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(Reports);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    const resolveButton = Array.from(host.querySelectorAll("button")).find(
      item => item.textContent?.includes("Resolve"),
    );
    resolveButton?.click();
    await vi.waitFor(() =>
      expect(resolvePostReport).toHaveBeenCalledWith({
        report_id: 12,
        resolved: true,
        conclusion: undefined,
      }),
    );
    await vi.waitFor(() => {
      const button = Array.from(host.querySelectorAll("button")).find(item =>
        item.textContent?.includes("Reopen"),
      );
      expect(button?.disabled).toBe(false);
    });

    const clickAction = (label: string) => {
      const button = Array.from(host.querySelectorAll("button")).find(item =>
        item.textContent?.includes(label),
      );
      button?.click();
    };
    clickAction("Remove");
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "forbidden",
      ),
    );
    await vi.waitFor(() => {
      const remove = Array.from(host.querySelectorAll("button")).find(item =>
        item.textContent?.includes("Remove"),
      );
      expect(remove?.disabled).toBe(false);
    });
    clickAction("Remove");
    await vi.waitFor(() =>
      expect(removePost).toHaveBeenLastCalledWith({
        post_id: 31,
        removed: true,
        reason: "Moderation action",
      }),
    );
    const reason = host.querySelector<HTMLInputElement>(".var-input__input");
    expect(reason).not.toBeNull();
    if (reason) {
      reason.value = "Repeated spam";
      reason.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await nextTick();
    clickAction("Ban from community");
    await vi.waitFor(() =>
      expect(banFromCommunity).toHaveBeenCalledWith({
        community_id: 4,
        person_id: 80,
        ban: true,
        reason: "Repeated spam",
        expires_at: undefined,
      }),
    );
    await vi.waitFor(() => {
      const banButton = Array.from(host.querySelectorAll("button"))
        .filter(item => item.textContent?.includes("Ban"))
        .at(-1);
      expect(banButton?.disabled).toBe(false);
    });
    const siteBanButton = Array.from(host.querySelectorAll("button"))
      .filter(item => item.textContent?.includes("Ban"))
      .at(-1);
    siteBanButton?.click();
    await vi.waitFor(() =>
      expect(banPerson).toHaveBeenCalledWith({
        person_id: 80,
        ban: true,
        reason: "Repeated spam",
        expires_at: undefined,
      }),
    );
    await vi.waitFor(() => {
      const restore = Array.from(host.querySelectorAll("button")).find(item =>
        item.textContent?.includes("Restore"),
      );
      expect(restore?.disabled).toBe(false);
    });
    clickAction("Restore");
    await vi.waitFor(() =>
      expect(removePost).toHaveBeenLastCalledWith({
        post_id: 31,
        removed: false,
        reason: "Repeated spam",
      }),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
