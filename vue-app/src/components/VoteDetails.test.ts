import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _IconComponent as Icon,
  _ListComponent as List,
  _LoadingComponent as Loading,
  _SpaceComponent as Space,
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
const vote = (id: number, name: string, displayName = name) =>
  ({
    creator: { id, name, display_name: displayName },
    is_upvote: true,
    creator_banned: false,
    creator_banned_from_community: false,
  }) as never;

describe("vote details", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    session.user = null;
  });

  async function mount(
    kind: "post" | "comment",
    admin: boolean,
    localUser: Record<string, unknown> = {},
  ) {
    session.user = {
      local_user_view: {
        person: { id: 1 },
        local_user: { id: 1, admin, ...localUser },
      },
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
    app.component("var-icon", Icon);
    app.component("var-list", List);
    app.component("var-loading", Loading);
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
      .mockResolvedValueOnce(
        success({ items: [vote(2, "voter", "Voter")], next_page: "next" }),
      )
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
      .mockResolvedValue(success({ items: [vote(2, "voter", "Voter")] }));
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

  it("keeps the current voters and disables pagination while a page is pending", async () => {
    let resolveNext!: (value: unknown) => void;
    const pending = new Promise(resolve => {
      resolveNext = resolve;
    });
    const list = vi
      .spyOn(lemmyApi, "listPostLikes")
      .mockResolvedValueOnce(
        success({ items: [vote(2, "voter", "Voter")], next_page: "next" }),
      )
      .mockImplementationOnce(() => pending as never);
    const { app, host, router } = await mount("post", true);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Votes"))
      ?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Voter"));

    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({
        post_id: 42,
        page_cursor: "next",
        limit: 20,
      }),
    );
    expect(host.textContent).toContain("Voter");
    expect(next()?.disabled).toBe(true);

    resolveNext(success({ items: [vote(3, "later", "Later")] }));
    await vi.waitFor(() => expect(host.textContent).toContain("Later"));

    app.unmount();
    router.options.history.destroy();
  });

  it("retries a failed page inline for vote details", async () => {
    const list = vi
      .spyOn(lemmyApi, "listPostLikes")
      .mockResolvedValueOnce(
        success({ items: [vote(2, "voter", "Voter")], next_page: "next" }),
      )
      .mockRejectedValueOnce(new Error("Votes unavailable"))
      .mockResolvedValueOnce(success({ items: [vote(3, "later", "Later")] }));
    const { app, host, router } = await mount("post", true);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Votes"))
      ?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Voter"));

    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Votes unavailable",
      ),
    );
    expect(host.textContent).toContain("Voter");

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await vi.waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({
        post_id: 42,
        page_cursor: "next",
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Later"));

    app.unmount();
    router.options.history.destroy();
  });

  it("appends voters in infinite-scroll mode", async () => {
    const list = vi
      .spyOn(lemmyApi, "listPostLikes")
      .mockResolvedValueOnce(
        success({ items: [vote(2, "voter", "Voter")], next_page: "next" }),
      )
      .mockResolvedValueOnce(success({ items: [vote(3, "later", "Later")] }));
    const { app, host, router } = await mount("post", true, {
      infinite_scroll_enabled: true,
    });
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Votes"))
      ?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Voter"));

    const listElement = () =>
      host.querySelector<
        HTMLElement & {
          __vueParentComponent?: {
            emit: (event: string, ...args: unknown[]) => void;
          };
        }
      >(".var-list");
    await vi.waitFor(() => expect(listElement()).not.toBeNull());
    listElement()?.__vueParentComponent?.emit("load");
    await vi.waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({
        post_id: 42,
        page_cursor: "next",
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Later"));
    expect(host.textContent).toContain("Voter");

    app.unmount();
    router.options.history.destroy();
  });
});
