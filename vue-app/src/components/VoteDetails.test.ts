import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _SpaceComponent as Space,
  _IconComponent as Icon,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import VoteDetails from "./VoteDetails.vue";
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
const vote = {
  creator: { id: 2, name: "voter", display_name: "Voter" },
  is_upvote: true,
  creator_banned: false,
  creator_banned_from_community: false,
} as never;

describe("vote details", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    session.user = null;
  });

  async function mount(kind: "post" | "comment", admin: boolean) {
    session.user = {
      local_user_view: { person: { id: 1 }, local_user: { id: 1, admin } },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(VoteDetails, { kind, id: 42 });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-space", Space);
    app.component("var-icon", Icon);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it("restricts details to admins, paginates post votes, and shows backend errors", async () => {
    const hidden = await mount("post", false);
    expect(hidden.host.querySelector("button")).toBeNull();
    hidden.app.unmount();
    hidden.router.options.history.destroy();

    const list = vi
      .spyOn(lemmyApi, "listPostLikes")
      .mockResolvedValueOnce(success({ items: [vote], next_page: "next" }))
      .mockResolvedValue({
        state: "failed",
        err: new Error("Votes unavailable"),
      } as never);
    const { app, host, router } = await mount("post", true);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Votes"))
      ?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Voter"));
    expect(list).toHaveBeenCalledWith({
      post_id: 42,
      page_cursor: undefined,
      limit: 20,
    });
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Votes unavailable",
      ),
    );
    expect(list).toHaveBeenLastCalledWith({
      post_id: 42,
      page_cursor: "next",
      limit: 20,
    });
    app.unmount();
    router.options.history.destroy();
  });

  it("requests comment vote details with the selected comment id", async () => {
    const list = vi
      .spyOn(lemmyApi, "listCommentLikes")
      .mockResolvedValue(success({ items: [vote] }));
    const { app, host, router } = await mount("comment", true);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Votes"))
      ?.click();
    await vi.waitFor(() =>
      expect(list).toHaveBeenCalledWith({
        comment_id: 42,
        page_cursor: undefined,
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Voter"));
    app.unmount();
    router.options.history.destroy();
  });
});
