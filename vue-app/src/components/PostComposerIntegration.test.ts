import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import PostComposer from "./PostComposer.vue";
import { postComposer } from "../services/postComposer";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

afterEach(() => {
  postComposer.value = undefined;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

it("keeps the docked publish button available and submits the actual form", async () => {
  const createPost = vi.spyOn(lemmyApi, "createPost").mockResolvedValue({
    state: "success",
    data: { post_view: { post: { id: 91 } } },
  } as never);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/post/:id", component: {} },
    ],
  });
  await router.push("/");
  postComposer.value = {
    visible: true,
    loading: false,
    queryKey: "[]",
    requestId: Symbol(),
    data: {
      site: { all_languages: [], site_view: { local_site: {} } },
      myUser: { local_user_view: { person: { id: 4, name: "alice" } } },
      selectedCommunity: {
        community_view: {
          community: { id: 8, name: "news", title: "News", nsfw: false },
          tags: [],
        },
      },
    } as never,
  };
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(PostComposer);
  app.use(router);
  app.provide("i18n", await createLocalization("en"));
  app.mount(host);
  const publish = host.querySelector<HTMLButtonElement>(
    '.composer-footer button[type="submit"]',
  )!;
  expect(publish.disabled).toBe(true);
  const title = host.querySelector<HTMLInputElement>(
    'input[aria-label="Title"]',
  )!;
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(title, "A docked post");
  title.dispatchEvent(new Event("input", { bubbles: true }));
  await vi.waitFor(() => expect(publish.disabled).toBe(false));
  publish.click();
  await vi.waitFor(() =>
    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({ community_id: 8, name: "A docked post" }),
    ),
  );
  await vi.waitFor(() =>
    expect(router.currentRoute.value.path).toBe("/post/91"),
  );
  app.unmount();
  router.options.history.destroy();
});
