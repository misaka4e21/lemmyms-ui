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

import PostDiscussion from "./PostDiscussion.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import {
  clearSession,
  loadCurrentUser,
  validateSession,
} from "../services/session";

const { dialog } = vi.hoisted(() => ({
  dialog: vi.fn().mockResolvedValue("confirm"),
}));
vi.mock("@varlet/ui", async importOriginal => {
  const actual = await importOriginal<typeof import("@varlet/ui")>();
  return {
    ...actual,
    Dialog: Object.assign(dialog, { install: vi.fn() }),
  };
});

const success = <T>(data: T) => ({ state: "success", data }) as never;
const discussion = {
  post: {
    post_view: {
      post: {
        id: 11,
        name: "Example post",
        url: "https://example.test",
        body: "Post body",
        nsfw: false,
        score: 1,
        upvotes: 2,
        downvotes: 1,
        comments: 2,
      },
      creator: { id: 4, name: "alice", display_name: "Alice" },
      community: { id: 8, name: "news", title: "News" },
      post_actions: {},
    },
    cross_posts: [],
  },
  comments: {
    items: [
      {
        comment: {
          id: 12,
          post_id: 11,
          path: "0.1",
          content: "Parent comment",
          score: 1,
          upvotes: 2,
          downvotes: 1,
          distinguished: false,
          deleted: false,
          removed: false,
        },
        creator: { id: 4, name: "alice" },
        comment_actions: {},
        post: { id: 11, name: "Example post" },
        community: { id: 8, name: "news", title: "News" },
      },
      {
        comment: {
          id: 13,
          post_id: 11,
          path: "0.1.2",
          content: "Nested reply",
          score: 1,
          upvotes: 2,
          downvotes: 1,
          distinguished: false,
          deleted: false,
          removed: false,
        },
        creator: { id: 5, name: "bob" },
        comment_actions: {},
        post: { id: 11, name: "Example post" },
        community: { id: 8, name: "news", title: "News" },
      },
    ],
  },
  myUser: { local_user_view: { person: { id: 4, name: "alice" } } },
};

describe("post discussion", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    localStorage.removeItem("video_volume_level");
    localStorage.removeItem("video_muted");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    dialog.mockReset().mockResolvedValue("confirm");
    clearSession();
  });

  async function mount(routeData = discussion) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/post/:post_id",
          component: PostDiscussion,
          meta: {
            routeData: { params: {}, query: {}, data: routeData },
            load: vi.fn().mockResolvedValue(routeData),
          },
        },
        { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
      ],
    });
    await router.push("/post/11");
    const app = createApp(PostDiscussion);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    return { app, host, router };
  }

  it("renders the discussion rail without a discovery request", async () => {
    const listCommunities = vi.spyOn(lemmyApi, "listCommunities");
    const search = vi.spyOn(lemmyApi, "search");
    const { app, host, router } = await mount();
    expect(host.textContent).toContain("News");
    expect(host.textContent).toContain("Alice");
    expect(listCommunities).not.toHaveBeenCalled();
    expect(search).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("shows the post source and copies Markdown and embed links", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const { app, host, router } = await mount();
    const findButton = (label: string) =>
      Array.from(document.body.querySelectorAll("button")).find(button =>
        button.textContent?.trim().includes(label),
      );

    findButton("More")?.click();
    await nextTick();
    findButton("View source")?.click();
    await nextTick();
    expect(host.querySelector(".post-source")?.textContent).toContain(
      "Post body",
    );

    findButton("More")?.click();
    await nextTick();
    findButton("Copy Markdown link")?.click();
    await vi.waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining("[Example post]("),
      ),
    );

    findButton("More")?.click();
    await nextTick();
    findButton("Copy embed link")?.click();
    await vi.waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining("/embed/post/11"),
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("hides other users' deleted leaf comments while retaining the author's own", async () => {
    const data = structuredClone(discussion) as any;
    data.comments.items[0].comment.deleted = true;
    data.comments.items[0].comment.child_count = 0;
    data.comments.items[1].comment.deleted = true;
    data.comments.items[1].comment.child_count = 0;
    const { app, host, router } = await mount(data);
    expect(host.querySelector("#comment-12")).not.toBeNull();
    expect(host.querySelector("#comment-12")?.textContent).not.toContain(
      "Parent comment",
    );
    expect(host.querySelector("#comment-13")).toBeNull();
    app.unmount();
    router.options.history.destroy();
  });

  it("opens and minimizes the docked comment editor without losing the draft", async () => {
    const { app, host, router } = await mount();
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Add a comment")!
      .click();
    await nextTick();
    const dock = host.querySelector<HTMLElement>(".comment-dock")!;
    const input = dock.querySelector<HTMLTextAreaElement>("textarea")!;
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(input, "Draft");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    dock
      .querySelector<HTMLButtonElement>('button[aria-label="Minimize"]')!
      .click();
    await nextTick();
    expect(dock.classList.contains("minimized")).toBe(true);
    expect(input.value).toBe("Draft");
    app.unmount();
    localStorage.removeItem("lemmyms:markdown-draft:comment:11:new");
    router.options.history.destroy();
  });

  it("keeps an unfinished top-level draft after submitting a reply", async () => {
    vi.spyOn(lemmyApi, "createComment").mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    const write = (input: HTMLTextAreaElement, value: string) => {
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )?.set?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Add a comment")!
      .click();
    await nextTick();
    const top = host.querySelector<HTMLTextAreaElement>(
      ".reply-editor textarea",
    )!;
    write(top, "Unfinished top-level draft");
    const parent = host.querySelector("#comment-12")!;
    Array.from(parent.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Reply")!
      .click();
    await nextTick();
    const reply = document.querySelector<HTMLTextAreaElement>(
      '.comment-dock textarea[aria-label="Reply"]',
    )!;
    write(reply, "A reply");
    const submit = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".comment-dock button"),
    ).find(button => button.textContent?.trim() === "Submit")!;
    await vi.waitFor(() => expect(submit.disabled).toBe(false));
    submit.click();
    await vi.waitFor(() => expect(lemmyApi.createComment).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(top.value).toBe("Unfinished top-level draft"),
    );
    app.unmount();
    localStorage.removeItem("lemmyms:markdown-draft:comment:11:new");
    router.options.history.destroy();
  });

  it("keeps separate drafts when switching reply targets", async () => {
    const { app, host, router } = await mount();
    const openReply = async (id: number) => {
      const parent = host.querySelector(`#comment-${id}`)!;
      Array.from(parent.querySelectorAll("button"))
        .find(button => button.textContent?.trim() === "Reply")!
        .click();
      await nextTick();
    };
    const setDraft = async (value: string) => {
      const textarea = document.querySelector<HTMLTextAreaElement>(
        '.comment-dock textarea[aria-label="Reply"]',
      )!;
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )?.set?.call(textarea, value);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      await nextTick();
    };
    await openReply(12);
    await setDraft("First reply draft");
    await openReply(13);
    await setDraft("Second reply draft");
    await openReply(12);
    expect(
      document.querySelector<HTMLTextAreaElement>(
        '.comment-dock textarea[aria-label="Reply"]',
      )?.value,
    ).toBe("First reply draft");
    await openReply(13);
    expect(
      document.querySelector<HTMLTextAreaElement>(
        '.comment-dock textarea[aria-label="Reply"]',
      )?.value,
    ).toBe("Second reply draft");
    app.unmount();
    localStorage.removeItem("lemmyms:markdown-draft:comment:11:reply:12");
    localStorage.removeItem("lemmyms:markdown-draft:comment:11:reply:13");
    router.options.history.destroy();
  });

  it("blocks replies to locked discussions except for authorized moderators", async () => {
    const data = structuredClone(discussion) as any;
    data.post.post_view.post.locked = true;
    data.comments.items[1].can_mod = true;
    const create = vi.spyOn(lemmyApi, "createComment");
    const { app, host, router } = await mount(data);
    const reply = (id: number) =>
      Array.from(
        host.querySelectorAll<HTMLButtonElement>(`#comment-${id} button`),
      ).find(button => button.textContent?.trim() === "Reply")!;
    expect(reply(12).disabled).toBe(true);
    expect(reply(13).disabled).toBe(false);
    host
      .querySelector<HTMLFormElement>("form.reply-editor")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(create).not.toHaveBeenCalled();
    app.unmount();
    router.options.history.destroy();
  });

  it("collapses nested replies and restores them on expand", async () => {
    const { app, host, router } = await mount();
    expect(host.querySelector("#comment-12")).not.toBeNull();
    expect(host.querySelector("#comment-13")).not.toBeNull();
    expect(
      host
        .querySelector<HTMLAnchorElement>("#comment-12 .comment-permalink")
        ?.getAttribute("href"),
    ).toBe("/post/11/12");
    const collapse = host.querySelector<HTMLButtonElement>(
      'button[aria-expanded="true"]',
    );
    expect(collapse).toBeDefined();
    collapse?.click();
    await vi.waitFor(() =>
      expect(collapse?.getAttribute("aria-expanded")).toBe("false"),
    );
    await vi.waitFor(() =>
      expect(host.querySelector("#comment-13")).toBeNull(),
    );
    const expand = host.querySelector<HTMLButtonElement>(
      'button[aria-expanded="false"]',
    );
    expand?.click();
    await vi.waitFor(() =>
      expect(host.querySelector("#comment-13")).not.toBeNull(),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("loads overlapping reply branches without duplicating comments and reports failures", async () => {
    const branchDiscussion = structuredClone(discussion) as any;
    branchDiscussion.comments.items[0].comment.child_count = 2;
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValueOnce({
        state: "failed",
        err: new Error("Reply request failed."),
      } as never)
      .mockResolvedValueOnce(
        success({
          items: [
            branchDiscussion.comments.items[1],
            {
              ...branchDiscussion.comments.items[1],
              comment: {
                ...branchDiscussion.comments.items[1].comment,
                id: 14,
                path: "0.1.2.14",
                content: "New branch",
              },
            },
          ],
        }),
      );
    const { app, host, router } = await mount(branchDiscussion);
    const loadReplies = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        /more repl/.test(button.textContent ?? ""),
      );
    loadReplies()?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Reply request failed.",
      ),
    );
    loadReplies()?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("New branch"));
    expect(host.querySelectorAll("#comment-13")).toHaveLength(1);
    expect(getComments).toHaveBeenCalledWith(
      expect.objectContaining({ post_id: 11, parent_id: 12, max_depth: 8 }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("loads subsequent pages of a reply branch using its cursor", async () => {
    const data = structuredClone(discussion) as any;
    data.comments.items[0].comment.child_count = 3;
    const child = (id: number) => ({
      ...data.comments.items[1],
      comment: { ...data.comments.items[1].comment, id, path: `0.1.2.${id}` },
    });
    const getComments = vi
      .spyOn(lemmyApi, "getComments")
      .mockResolvedValueOnce(
        success({ items: [child(14)], next_page: "next-replies" }),
      )
      .mockResolvedValueOnce(success({ items: [child(15)] }));
    const { app, host, router } = await mount(data);
    const load = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        /more repl/.test(button.textContent ?? ""),
      );
    load()!.click();
    await vi.waitFor(() =>
      expect(host.querySelector("#comment-14")).not.toBeNull(),
    );
    await vi.waitFor(() => expect(load()?.disabled).toBe(false));
    load()!.click();
    await vi.waitFor(() =>
      expect(host.querySelector("#comment-15")).not.toBeNull(),
    );
    expect(getComments).toHaveBeenLastCalledWith(
      expect.objectContaining({ parent_id: 12, page_cursor: "next-replies" }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("keeps comment view and compatible sorting in the route", async () => {
    const { app, host, router } = await mount();
    const selectors = host.querySelectorAll<HTMLElement>(
      ".comment-heading .localized-select",
    );
    (selectors[0] as any).__vueParentComponent.emit(
      "update:modelValue",
      "flat",
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.query.view).toBe("Flat"),
    );
    (selectors[1] as any).__vueParentComponent.emit("update:modelValue", "hot");
    await vi.waitFor(() => {
      expect(router.currentRoute.value.query.sort).toBe("hot");
      expect(router.currentRoute.value.query.view).toBeUndefined();
    });
    app.unmount();
    router.options.history.destroy();
  });

  it("applies account media, avatar, NSFW, and link preferences", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true }), { status: 200 }),
        ),
    );
    await validateSession();
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
      state: "success",
      data: {
        local_user_view: {
          local_user: {
            show_avatars: false,
            show_media: false,
            show_nsfw: false,
            blur_nsfw: false,
            open_links_in_new_tab: true,
            show_bot_accounts: true,
            collapse_bot_comments: true,
            show_score: false,
            show_upvotes: false,
            show_downvotes: "hide",
          },
        },
      },
    } as never);
    await loadCurrentUser();

    const sensitiveDiscussion = {
      ...discussion,
      post: {
        ...discussion.post,
        post_view: {
          ...discussion.post.post_view,
          post: { ...discussion.post.post_view.post, nsfw: true },
          community: { ...discussion.post.post_view.community, nsfw: false },
        },
      },
      comments: {
        ...discussion.comments,
        items: [
          discussion.comments.items[0],
          {
            ...discussion.comments.items[1],
            creator: {
              ...discussion.comments.items[1].creator,
              bot_account: true,
            },
          },
        ],
      },
    };
    const { app, host, router } = await mount(sensitiveDiscussion);
    expect(host.textContent).not.toContain("Post body");
    expect(host.querySelector("video, audio, iframe, .post-image")).toBeNull();
    const showSensitiveLabel = (await createLocalization("en")).t("show_nsfw");
    const revealButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes(showSensitiveLabel),
    );
    expect(revealButton).toBeDefined();
    revealButton?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Post body"));
    expect(host.textContent).not.toContain("Nested reply");
    const showBotComment = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Show bot comment"),
    );
    expect(showBotComment).toBeDefined();
    showBotComment?.click();
    await vi.waitFor(() => expect(host.textContent).toContain("Nested reply"));
    expect(host.querySelector(".post-heading")?.textContent).not.toContain(
      "points",
    );
    expect(
      host.querySelector<HTMLAnchorElement>('a[href="https://example.test"]')
        ?.target,
    ).toBe("_blank");
    app.unmount();
    router.options.history.destroy();
  });

  it("sends post votes and refreshes from the backend", async () => {
    const like = vi.spyOn(lemmyApi, "likePost").mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Upvote"))
      ?.click();
    await vi.waitFor(() =>
      expect(like).toHaveBeenCalledWith({ post_id: 11, is_upvote: true }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.meta.load).toHaveBeenCalled(),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("saves, hides, edits, and deletes posts through their Lemmy actions", async () => {
    const save = vi.spyOn(lemmyApi, "savePost").mockResolvedValue(success({}));
    const hide = vi.spyOn(lemmyApi, "hidePost").mockResolvedValue(success({}));
    const edit = vi.spyOn(lemmyApi, "editPost").mockResolvedValue(success({}));
    const remove = vi
      .spyOn(lemmyApi, "deletePost")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    const click = (label: string) =>
      Array.from(host.querySelectorAll("button"))
        .find(button => button.textContent?.trim() === label)
        ?.click();
    const waitForIdle = () =>
      vi.waitFor(() =>
        expect(
          Array.from(
            host.querySelectorAll<HTMLButtonElement>(
              ".post-body .actions button",
            ),
          ).every(button => !button.disabled),
        ).toBe(true),
      );

    click("Save");
    await vi.waitFor(() =>
      expect(save).toHaveBeenCalledWith({ post_id: 11, save: true }),
    );
    await waitForIdle();
    click("Hide");
    await vi.waitFor(() =>
      expect(hide).toHaveBeenCalledWith({ post_id: 11, hide: true }),
    );
    await waitForIdle();
    click("Edit");
    await waitForIdle();
    host
      .querySelector<HTMLFormElement>(".post-body form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith(
        expect.objectContaining({
          post_id: 11,
          name: "Example post",
          url: "https://example.test",
          body: "Post body",
          nsfw: false,
        }),
      ),
    );
    await waitForIdle();
    click("Delete");
    await vi.waitFor(() =>
      expect(remove).toHaveBeenCalledWith({ post_id: 11, deleted: true }),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("submits comment Markdown", async () => {
    const createComment = vi
      .spyOn(lemmyApi, "createComment")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    const input = host.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Add a comment"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(input, "A **new** comment");
    input?.dispatchEvent(new Event("input", { bubbles: true }));
    const submit = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "Reply",
    );
    await vi.waitFor(() => expect(submit?.disabled).toBe(false));
    submit?.click();
    await vi.waitFor(() =>
      expect(createComment).toHaveBeenCalledWith({
        post_id: 11,
        parent_id: undefined,
        content: "A **new** comment",
      }),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("submits the selected comment language", async () => {
    const localized = structuredClone(discussion) as any;
    localized.site = {
      all_languages: [
        { id: 1, name: "English" },
        { id: 2, name: "French" },
      ],
      site_view: { local_site: { image_upload_disabled: true } },
    };
    const createComment = vi
      .spyOn(lemmyApi, "createComment")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount(localized);
    expect(
      host.querySelector<HTMLInputElement>(".reply-editor input[type='file']")
        ?.disabled,
    ).toBe(true);
    const languageSelect = host.querySelector<HTMLElement>(
      ".reply-editor .localized-select .var-select",
    );
    languageSelect?.click();
    await nextTick();
    (languageSelect as any)?.__vueParentComponent?.emit("update:modelValue", 2);
    await nextTick();
    const frenchOption = Array.from(
      document.querySelectorAll<HTMLElement>(".var-option"),
    ).find(option => option.textContent?.includes("French"));
    frenchOption?.click();
    const input = host.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Add a comment"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(input, "Bonjour");
    input?.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() =>
      expect(
        Array.from(
          host.querySelectorAll<HTMLButtonElement>(".reply-editor button"),
        ).find(button => button.textContent?.trim() === "Reply")?.disabled,
      ).toBe(false),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Reply")
      ?.click();
    await vi.waitFor(() =>
      expect(createComment).toHaveBeenCalledWith({
        post_id: 11,
        parent_id: undefined,
        content: "Bonjour",
        language_id: 2,
      }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("retains an edited comment's language in the update request", async () => {
    const localized = structuredClone(discussion) as any;
    localized.comments.items[0].comment.language_id = 2;
    localized.site = {
      all_languages: [
        { id: 1, name: "English" },
        { id: 2, name: "French" },
      ],
    };
    const editComment = vi
      .spyOn(lemmyApi, "editComment")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount(localized);
    const parent = host.querySelector<HTMLElement>("#comment-12")!;
    Array.from(parent.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Edit")
      ?.click();
    await nextTick();
    parent
      .querySelector<HTMLFormElement>("form.editor")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(editComment).toHaveBeenCalledWith({
        comment_id: 12,
        content: "Parent comment",
        language_id: 2,
      }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the edit form available and reports authorization failures", async () => {
    vi.spyOn(lemmyApi, "editPost").mockResolvedValue({
      state: "failed",
      err: new Error("Not authorized to edit this post."),
    } as never);
    const { app, host, router } = await mount();
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Edit")
      ?.click();
    await nextTick();
    host
      .querySelector<HTMLFormElement>(".post-body form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Not authorized to edit this post.",
      ),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("shows API errors when a comment is rejected", async () => {
    vi.spyOn(lemmyApi, "createComment").mockResolvedValue({
      state: "failed",
      err: new Error("Comment rejected"),
    } as never);
    const { app, host, router } = await mount();
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Add a comment")!
      .click();
    await nextTick();
    const input = host.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Add a comment"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(input, "Rejected comment");
    input?.dispatchEvent(new Event("input", { bubbles: true }));
    const submit = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "Reply",
    );
    await vi.waitFor(() => expect(submit?.disabled).toBe(false));
    submit?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Comment rejected",
      ),
    );
    expect(input?.value).toBe("Rejected comment");
    app.unmount();
    router.options.history.destroy();
  });

  it("replies to, edits, and deletes an owned comment", async () => {
    const createComment = vi
      .spyOn(lemmyApi, "createComment")
      .mockResolvedValue(success({}));
    const editComment = vi
      .spyOn(lemmyApi, "editComment")
      .mockResolvedValue(success({}));
    const deleteComment = vi
      .spyOn(lemmyApi, "deleteComment")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    const parent = host.querySelector<HTMLElement>("#comment-12")!;
    Array.from(parent.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Reply")
      ?.click();
    await nextTick();
    const replyEditor = document.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Reply"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(replyEditor, "A nested reply");
    replyEditor?.dispatchEvent(new Event("input", { bubbles: true }));
    const submitReply = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".comment-dock button"),
    ).find(button => button.textContent?.trim() === "Submit");
    await vi.waitFor(() => expect(submitReply?.disabled).toBe(false));
    submitReply?.click();
    await vi.waitFor(() =>
      expect(createComment).toHaveBeenCalledWith({
        post_id: 11,
        parent_id: 12,
        content: "A nested reply",
      }),
    );

    const refreshedParent = host.querySelector<HTMLElement>("#comment-12")!;
    Array.from(refreshedParent.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Edit")
      ?.click();
    await nextTick();
    const editEditor = refreshedParent.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Edit comment"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(editEditor, "Edited parent");
    editEditor?.dispatchEvent(new Event("input", { bubbles: true }));
    refreshedParent
      .querySelector<HTMLFormElement>("form.editor")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(editComment).toHaveBeenCalledWith({
        comment_id: 12,
        content: "Edited parent",
      }),
    );

    const finalParent = host.querySelector<HTMLElement>("#comment-12")!;
    await vi.waitFor(() =>
      expect(
        Array.from(finalParent.querySelectorAll("button")).find(
          button => button.textContent?.trim() === "Delete",
        )?.disabled,
      ).toBe(false),
    );
    Array.from(finalParent.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Delete")
      ?.click();
    await vi.waitFor(() =>
      expect(deleteComment).toHaveBeenCalledWith({
        comment_id: 12,
        deleted: true,
      }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("submits post and comment reports with their reasons", async () => {
    const postReport = vi
      .spyOn(lemmyApi, "createPostReport")
      .mockResolvedValue(success({}));
    const commentReport = vi
      .spyOn(lemmyApi, "createCommentReport")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();
    const click = (buttons: ParentNode, label: string) =>
      Array.from(buttons.querySelectorAll("button"))
        .find(button => button.textContent?.trim() === label)
        ?.click();
    click(host.querySelector(".post-body")!, "Report");
    await nextTick();
    const postForm = host.querySelector<HTMLFormElement>(".post-body form");
    const postReason = postForm?.querySelector<HTMLTextAreaElement>("textarea");
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(postReason, "Post report reason");
    postReason?.dispatchEvent(new Event("input", { bubbles: true }));
    postForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(postReport).toHaveBeenCalledWith({
        post_id: 11,
        reason: "Post report reason",
      }),
    );

    const parent = host.querySelector<HTMLElement>("#comment-12")!;
    await vi.waitFor(() =>
      expect(
        Array.from(parent.querySelectorAll<HTMLButtonElement>("button")).find(
          button => button.textContent?.trim() === "Report",
        )?.disabled,
      ).toBe(false),
    );
    click(parent, "Report");
    await nextTick();
    const commentForm = parent.querySelector<HTMLFormElement>("form.editor");
    const commentReason =
      commentForm?.querySelector<HTMLTextAreaElement>("textarea");
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(commentReason, "Comment report reason");
    commentReason?.dispatchEvent(new Event("input", { bubbles: true }));
    commentForm?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(commentReport).toHaveBeenCalledWith({
        comment_id: 12,
        reason: "Comment report reason",
      }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("exposes permissioned post and comment moderation controls", async () => {
    const modDiscussion = structuredClone(discussion) as any;
    modDiscussion.post.post_view.can_mod = true;
    modDiscussion.post.post_view.post.locked = false;
    modDiscussion.post.post_view.post.removed = false;
    modDiscussion.post.post_view.post.featured_community = false;
    modDiscussion.comments.items[0].can_mod = true;
    modDiscussion.comments.items[0].comment.locked = false;
    modDiscussion.comments.items[0].comment.removed = false;
    const lockPost = vi
      .spyOn(lemmyApi, "lockPost")
      .mockResolvedValue(success({}));
    const featurePost = vi
      .spyOn(lemmyApi, "featurePost")
      .mockResolvedValue(success({}));
    const lockComment = vi
      .spyOn(lemmyApi, "lockComment")
      .mockResolvedValue(success({}));
    const distinguishComment = vi
      .spyOn(lemmyApi, "distinguishComment")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount(modDiscussion);
    host
      .querySelector<HTMLButtonElement>(".post-moderation-menu button")
      ?.click();
    const postMenu = document.querySelector<HTMLElement>(".post-moderation")!;
    const commentMenu = document.querySelector<HTMLElement>(
      '.comment-moderation[data-comment-id="12"]',
    )!;
    const clickMod = (root: ParentNode, index: number) =>
      root
        .querySelectorAll<HTMLButtonElement>(".moderation-actions button")
        [index]?.click();
    const waitForModerationIdle = (root: ParentNode) =>
      vi.waitFor(() =>
        expect(
          root.querySelector<HTMLButtonElement>(".moderation-actions button")
            ?.disabled,
        ).toBe(false),
      );

    clickMod(postMenu.parentElement!, 0);
    await vi.waitFor(() =>
      expect(lockPost).toHaveBeenCalledWith({
        post_id: 11,
        locked: true,
        reason: "",
      }),
    );
    await waitForModerationIdle(postMenu.parentElement!);
    clickMod(postMenu.parentElement!, 2);
    await vi.waitFor(() =>
      expect(featurePost).toHaveBeenCalledWith({
        post_id: 11,
        featured: true,
        feature_type: "community",
      }),
    );

    const comment = commentMenu.parentElement!;
    host
      .querySelector<HTMLButtonElement>(
        "#comment-12 .comment-moderation-menu button",
      )
      ?.click();
    await waitForModerationIdle(comment);
    clickMod(comment, 0);
    await vi.waitFor(() =>
      expect(lockComment).toHaveBeenCalledWith({
        comment_id: 12,
        locked: true,
        reason: "",
      }),
    );
    await waitForModerationIdle(comment);
    clickMod(comment, 2);
    await vi.waitFor(() =>
      expect(distinguishComment).toHaveBeenCalledWith({
        comment_id: 12,
        distinguished: true,
      }),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("allows moderators to edit posts and admins to purge content with confirmation and a reason", async () => {
    const modDiscussion = structuredClone(discussion) as any;
    modDiscussion.post.post_view.can_mod = true;
    modDiscussion.myUser.local_user_view.person.id = 99;
    modDiscussion.myUser.local_user_view.local_user = { admin: true };
    modDiscussion.comments.items[0].can_mod = true;
    const purgeComment = vi
      .spyOn(lemmyApi, "purgeComment")
      .mockResolvedValue(success({ success: true }));
    const purgePost = vi
      .spyOn(lemmyApi, "purgePost")
      .mockResolvedValue(success({ success: true }));
    const modEdit = vi
      .spyOn(lemmyApi, "modEditPost")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount(modDiscussion);
    host
      .querySelector<HTMLButtonElement>(".post-moderation-menu button")
      ?.click();
    expect(
      Array.from(host.querySelectorAll("button")).some(
        button => button.textContent?.trim() === "Edit as mod",
      ),
    ).toBe(true);
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Edit as mod")
      ?.click();
    await nextTick();
    host
      .querySelector<HTMLFormElement>(".post-body form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(modEdit).toHaveBeenCalledWith({
        post_id: 11,
        nsfw: false,
        tags: [],
      }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.meta.load).toHaveBeenCalled(),
    );
    const reason = document.querySelector<HTMLInputElement>(
      ".post-moderation input, .post-moderation textarea",
    );
    if (reason) {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(reason, "spam investigation");
      reason.dispatchEvent(new Event("input", { bubbles: true }));
      reason.dispatchEvent(new Event("change", { bubbles: true }));
    }
    await nextTick();
    host
      .querySelector<HTMLButtonElement>(
        "#comment-12 .comment-moderation-menu button",
      )
      ?.click();
    const commentPurgeButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '.comment-moderation[data-comment-id="12"] button',
      ),
    ).find(button => button.textContent?.includes("Purge comment"));
    commentPurgeButton?.click();
    await vi.waitFor(() =>
      expect(purgeComment).toHaveBeenCalledWith({
        comment_id: 12,
        reason: "spam investigation",
      }),
    );
    host
      .querySelector<HTMLButtonElement>(".post-moderation-menu button")
      ?.click();
    const purgeButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".post-moderation button"),
    ).find(button => button.textContent?.includes("Purge post"));
    expect(purgeButton?.disabled).toBe(false);
    dialog.mockResolvedValueOnce("cancel");
    purgeButton?.click();
    await vi.waitFor(() => expect(dialog).toHaveBeenCalledTimes(2));
    expect(purgePost).not.toHaveBeenCalled();
    purgeButton?.click();
    await vi.waitFor(() =>
      expect(purgePost).toHaveBeenCalledWith({
        post_id: 11,
        reason: "spam investigation",
      }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe("/c/news"),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("restores and persists media volume and mute preferences", async () => {
    const videoDiscussion = structuredClone(discussion) as any;
    videoDiscussion.post.post_view.post.url = "https://media.example/video.mp4";
    localStorage.setItem("video_volume_level", "0.4");
    localStorage.setItem("video_muted", "true");
    const { app, host, router } = await mount(videoDiscussion);
    const video = host.querySelector<HTMLVideoElement>("video");
    expect(video).not.toBeNull();
    video?.dispatchEvent(new Event("loadstart"));
    expect(video?.volume).toBeCloseTo(0.4);
    expect(video?.muted).toBe(true);
    if (video) {
      video.volume = 0.75;
      video.muted = false;
      video.dispatchEvent(new Event("volumechange"));
    }
    expect(localStorage.getItem("video_volume_level")).toBe("0.75");
    expect(localStorage.getItem("video_muted")).toBe("false");
    app.unmount();
    router.options.history.destroy();
  });
});
