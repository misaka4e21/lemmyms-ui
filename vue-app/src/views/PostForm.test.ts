import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _AutoCompleteComponent as AutoComplete,
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _UploaderComponent as Uploader,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import PostForm from "./PostForm.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const formData = {
  site: { all_languages: [] },
  myUser: { local_user_view: { person: { id: 4, name: "alice" } } },
  selectedCommunity: {
    community_view: {
      community: { id: 8, name: "news", title: "News", nsfw: false },
      tags: [],
    },
  },
};

describe("post form", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    localStorage.removeItem("lemmyms:markdown-draft:post:create");
    vi.restoreAllMocks();
  });

  async function mount(routeData = formData) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/create_post",
          component: PostForm,
          meta: { routeData: { params: {}, query: {}, data: routeData } },
        },
        { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
      ],
    });
    await router.push("/create_post");
    const app = createApp(PostForm);
    app.component("var-button", Button);
    app.component("var-auto-complete", AutoComplete);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-uploader", Uploader);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    return { app, host, router };
  }

  it("creates a post with the selected community and Markdown content", async () => {
    const createPost = vi.spyOn(lemmyApi, "createPost").mockResolvedValue({
      state: "success",
      data: { post_view: { post: { id: 91 } } },
    } as never);
    const { app, host, router } = await mount();
    const title = host.querySelector<HTMLInputElement>(
      'input[aria-label="Title"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(title, "A new post");
    title?.dispatchEvent(new Event("input", { bubbles: true }));
    const body = host.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Body"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set?.call(body, "**Markdown** body");
    body?.dispatchEvent(new Event("input", { bubbles: true }));
    const submit = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "Create post",
    );
    await vi.waitFor(() => expect(submit?.disabled).toBe(false));
    submit?.click();
    await vi.waitFor(() =>
      expect(createPost).toHaveBeenCalledWith(
        expect.objectContaining({
          community_id: 8,
          name: "A new post",
          body: "**Markdown** body",
        }),
      ),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe("/post/91"),
    );
    expect(
      localStorage.getItem("lemmyms:markdown-draft:post:create"),
    ).toBeNull();
    app.unmount();
    router.options.history.destroy();
  });

  it("previews an image URL and reminds the author to add alt text", async () => {
    const { app, host, router } = await mount();
    const url = host.querySelector<HTMLInputElement>(
      'input[aria-label="URL"]',
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(url, "https://example.test/photo.png");
    url.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() =>
      expect(
        host.querySelector('img[src="https://example.test/photo.png"]'),
      ).not.toBeNull(),
    );
    expect(host.querySelector(".media-warning")).not.toBeNull();
    const alt = host.querySelector<HTMLInputElement>(
      'input[aria-label="Alt text"]',
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(alt, "A cat");
    alt.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() =>
      expect(host.querySelector(".media-warning")).toBeNull(),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("keeps scheduling controls in a dialog and submits the selected time", async () => {
    const createPost = vi.spyOn(lemmyApi, "createPost").mockResolvedValue({
      state: "success",
      data: { post_view: { post: { id: 91 } } },
    } as never);
    const { app, host, router } = await mount();
    const title = host.querySelector<HTMLInputElement>(
      'input[aria-label="Title"]',
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(title, "Scheduled post");
    title.dispatchEvent(new Event("input", { bubbles: true }));
    expect(host.querySelector(".var-date-picker")).toBeNull();
    const schedule = Array.from(host.querySelectorAll("button")).find(button =>
      button.textContent?.includes("Schedule"),
    );
    expect(schedule).toBeDefined();
    schedule!.click();
    await vi.waitFor(() =>
      expect(
        document.querySelector(".schedule-dialog .var-date-picker"),
      ).not.toBeNull(),
    );
    const date = document.querySelector<HTMLElement>(
      ".schedule-dialog .var-date-picker",
    )!;
    const time = document.querySelector<HTMLElement>(
      ".schedule-dialog .var-time-picker",
    )!;
    (date as any).__vueParentComponent.emit("update:modelValue", "2099-01-02");
    (time as any).__vueParentComponent.emit("update:modelValue", "12:30");
    await vi.waitFor(() =>
      expect(schedule!.textContent).toContain("2099-01-02"),
    );
    host
      .querySelector<HTMLFormElement>("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(createPost).toHaveBeenCalledWith(
        expect.objectContaining({
          scheduled_publish_time_at: Math.floor(
            new Date("2099-01-02T12:30").getTime() / 1000,
          ),
        }),
      ),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("offers metadata, related posts, and archive tools without blocking composition", async () => {
    vi.spyOn(lemmyApi, "getSiteMetadata").mockResolvedValue({
      state: "success",
      data: { metadata: { title: "Suggested title" } },
    } as never);
    vi.spyOn(lemmyApi, "getPosts").mockResolvedValue({
      state: "success",
      data: {
        items: [
          {
            post: { id: 44, name: "Related post" },
            community: { name: "news" },
          },
        ],
      },
    } as never);
    const { app, host, router } = await mount();
    const setInput = (selector: string, value: string) => {
      const input = host.querySelector<HTMLInputElement>(selector);
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, value);
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    };
    setInput('input[aria-label="URL"]', "https://example.test/article");
    setInput('input[aria-label="Title"]', "Example");
    await vi.waitFor(
      () => expect(host.textContent).toContain("Suggested title"),
      { timeout: 3000 },
    );
    expect(host.textContent).toContain("Related post");
    expect(host.textContent).toContain("archive.org");
    const submit = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "Create post",
    );
    expect(submit?.disabled).toBe(false);
    app.unmount();
    router.options.history.destroy();
  });

  it("ignores stale metadata responses when the URL changes", async () => {
    let resolveOld!: (result: unknown) => void;
    vi.spyOn(lemmyApi, "getSiteMetadata")
      .mockImplementationOnce(
        () => new Promise(resolve => (resolveOld = resolve)) as never,
      )
      .mockResolvedValueOnce({
        state: "success",
        data: { metadata: { title: "Current title" } },
      } as never);
    const { app, host, router } = await mount();
    const setUrl = (value: string) => {
      const input = host.querySelector<HTMLInputElement>(
        'input[aria-label="URL"]',
      );
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, value);
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    };
    setUrl("https://example.test/old");
    await new Promise(resolve => setTimeout(resolve, 400));
    setUrl("https://example.test/current");
    await vi.waitFor(
      () => expect(lemmyApi.getSiteMetadata).toHaveBeenCalledTimes(2),
      { timeout: 3000 },
    );
    resolveOld({
      state: "success",
      data: { metadata: { title: "Stale title" } },
    });
    await vi.waitFor(() => expect(host.textContent).toContain("Current title"));
    expect(host.textContent).not.toContain("Stale title");
    app.unmount();
    router.options.history.destroy();
  });

  it("keeps creation enabled when metadata lookup fails", async () => {
    vi.spyOn(lemmyApi, "getSiteMetadata").mockResolvedValue({
      state: "failed",
      err: new Error("Metadata unavailable."),
    } as never);
    vi.spyOn(lemmyApi, "createPost").mockResolvedValue({
      state: "success",
      data: { post_view: { post: { id: 92 } } },
    } as never);
    const { app, host, router } = await mount();
    const setInput = (selector: string, value: string) => {
      const input = host.querySelector<HTMLInputElement>(selector);
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, value);
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    };
    setInput('input[aria-label="URL"]', "https://example.test/unavailable");
    setInput('input[aria-label="Title"]', "Still publishable");
    await vi.waitFor(
      () => expect(host.textContent).toContain("Metadata unavailable."),
      { timeout: 3000 },
    );
    const submit = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "Create post",
    );
    expect(submit?.disabled).toBe(false);
    submit?.click();
    await vi.waitFor(() => expect(lemmyApi.createPost).toHaveBeenCalled());
    app.unmount();
    router.options.history.destroy();
  });

  it("disables inline and standalone uploads when the site blocks uploads", async () => {
    const data = {
      ...formData,
      site: {
        ...formData.site,
        site_view: { local_site: { image_upload_disabled: true } },
      },
    };
    const { app, host, router } = await mount(data);
    expect(
      host.querySelector<HTMLInputElement>('input[type="file"]')?.disabled,
    ).toBe(true);
    expect(host.querySelector(".image-picker")).toBeNull();
    app.unmount();
    router.options.history.destroy();
  });
});
