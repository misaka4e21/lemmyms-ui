import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _InputComponent as Input,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";
import type { PostView } from "lemmy-js-client";

import FeedItemActions from "./FeedItemActions.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const { session } = vi.hoisted(() => ({ session: { user: null as unknown } }));
vi.mock("../services/session", () => ({
  currentUser: {
    get value() {
      return session.user;
    },
  },
}));
const success = <T>(data: T) => ({ state: "success", data }) as never;
const post = {
  post: {
    id: 15,
    name: "Feed post",
    locked: false,
    removed: false,
    featured_community: false,
  },
  creator: { id: 3, name: "alice" },
  community: { id: 8, name: "news" },
  post_actions: {},
  person_actions: {},
  community_actions: {},
  can_mod: false,
} as unknown as PostView;

describe("feed item actions", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    session.user = null;
  });

  async function mount(item = post, load?: () => Promise<unknown>) {
    session.user = {
      local_user_view: {
        person: { id: 1 },
        local_user: { id: 1, admin: false },
      },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/",
          component: { template: "<div />" },
          ...(load ? { meta: { load } } : {}),
        },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(FeedItemActions, { item });
    app.component("var-button", Button);
    app.component("var-input", Input);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it("keeps user actions in the feed and reports backend failures", async () => {
    const vote = vi
      .spyOn(lemmyApi, "likePost")
      .mockResolvedValueOnce({
        state: "failed",
        err: new Error("Vote denied"),
      } as never)
      .mockResolvedValue(success({}));
    const save = vi.spyOn(lemmyApi, "savePost").mockResolvedValue(success({}));
    const hide = vi.spyOn(lemmyApi, "hidePost").mockResolvedValue(success({}));
    const report = vi
      .spyOn(lemmyApi, "createPostReport")
      .mockResolvedValue(success({}));
    const blockPerson = vi
      .spyOn(lemmyApi, "blockPerson")
      .mockResolvedValue(success({}));
    const blockCommunity = vi
      .spyOn(lemmyApi, "blockCommunity")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    const click = async (label: string) => {
      const button = Array.from(host.querySelectorAll("button")).find(item =>
        item.textContent?.includes(label),
      );
      await vi.waitFor(() => expect(button?.disabled).toBe(false));
      button?.click();
    };

    await click("Upvote");
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Vote denied",
      ),
    );
    await click("Upvote");
    await vi.waitFor(() =>
      expect(vote).toHaveBeenLastCalledWith({ post_id: 15, is_upvote: true }),
    );
    await click("Save");
    await vi.waitFor(() =>
      expect(save).toHaveBeenCalledWith({ post_id: 15, save: true }),
    );
    await click("Hide");
    await vi.waitFor(() =>
      expect(hide).toHaveBeenCalledWith({ post_id: 15, hide: true }),
    );
    await click("Block user");
    await vi.waitFor(() =>
      expect(blockPerson).toHaveBeenCalledWith({ person_id: 3, block: true }),
    );
    await click("Block community");
    await vi.waitFor(() =>
      expect(blockCommunity).toHaveBeenCalledWith({
        community_id: 8,
        block: true,
      }),
    );
    await click("Report");
    const reason = host.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Report reason"]',
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(reason, "Spam");
    reason.dispatchEvent(new Event("input", { bubbles: true }));
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(report).toHaveBeenCalledWith({ post_id: 15, reason: "Spam" }),
    );
    expect(router.currentRoute.value.path).toBe("/");
    app.unmount();
    router.options.history.destroy();
  });

  it("hides disabled votes and disables voting for a community-banned user", async () => {
    const item = structuredClone(post);
    item.community.post_downvotes = "disable";
    item.community_actions = { received_ban_at: "2026-01-01" };
    const { app, host, router } = await mount(item);
    const buttons = Array.from(host.querySelectorAll("button"));
    expect(
      buttons.find(button => button.textContent?.includes("Downvote")),
    ).toBeUndefined();
    expect(
      buttons.find(button => button.textContent?.includes("Upvote"))?.disabled,
    ).toBe(true);
    app.unmount();
    router.options.history.destroy();
  });

  it("shows moderator controls and applies moderation in place", async () => {
    const modPost = { ...post, can_mod: true } as PostView;
    const lock = vi.spyOn(lemmyApi, "lockPost").mockResolvedValue(success({}));
    const { app, host, router } = await mount(modPost);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Lock post"))
      ?.click();
    await vi.waitFor(() =>
      expect(lock).toHaveBeenCalledWith({
        post_id: 15,
        locked: true,
        reason: "",
      }),
    );
    expect(router.currentRoute.value.path).toBe("/");
    app.unmount();
    router.options.history.destroy();
  });

  it("reloads the current page data after a successful item mutation", async () => {
    const load = vi.fn().mockResolvedValue({});
    vi.spyOn(lemmyApi, "savePost").mockResolvedValue(success({}));
    const { app, host, router } = await mount(post, load);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Save"))
      ?.click();
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
    app.unmount();
    router.options.history.destroy();
  });
});
