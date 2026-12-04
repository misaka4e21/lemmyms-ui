import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import PostComposerRoute from "./PostComposerRoute.vue";
import { createLocalization } from "../services/localization";
import { openPostComposer } from "../services/postComposer";

vi.mock("../services/postComposer", () => ({ openPostComposer: vi.fn() }));
afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = "";
});

it("opens an old create-post link in the docked editor with its context", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/create_post", component: PostComposerRoute },
    ],
  });
  await router.push("/create_post?communityId=7&crossPostId=9");
  const app = createApp(PostComposerRoute);
  app.use(router);
  app.provide("i18n", await createLocalization("en"));
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  await vi.waitFor(() =>
    expect(openPostComposer).toHaveBeenCalledWith(router, {
      communityId: "7",
      crossPostId: "9",
    }),
  );
  expect(router.currentRoute.value.path).toBe("/");
  app.unmount();
  router.options.history.destroy();
});
