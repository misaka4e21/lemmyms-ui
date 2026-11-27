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
    vi.restoreAllMocks();
  });

  async function mount() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/create_post",
          component: PostForm,
          meta: { routeData: { params: {}, query: {}, data: formData } },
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
    app.unmount();
    router.options.history.destroy();
  });
});
