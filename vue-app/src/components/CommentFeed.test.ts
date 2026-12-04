import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import CommentFeed from "./CommentFeed.vue";
import { createLocalization } from "../services/localization";
import { clearSession, loadCurrentUser } from "../services/session";
import { lemmyApi } from "../services/api";

afterEach(() => {
  clearSession();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("does not render content from deleted or removed comments in feeds", async () => {
  const comment = (id: number, content: string, flags: object) => ({
    comment: {
      id,
      post_id: 1,
      content,
      score: 0,
      upvotes: 0,
      downvotes: 0,
      ...flags,
    },
    creator: { id, name: `person${id}`, local: true },
    post: { id: 1, name: "Example post" },
    community: { id: 1, name: "news", title: "News", local: true },
  });
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/comment/:id", component: {} },
      { path: "/post/:id/:comment?", component: {} },
      { path: "/u/:id", component: {} },
      { path: "/c/:name", component: {} },
    ],
  });
  await router.push("/");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(CommentFeed, {
    comments: [
      comment(1, "deleted secret", { deleted: true, child_count: 1 }),
      comment(2, "removed secret", { removed: true }),
      comment(3, "visible comment", {}),
      comment(4, "deleted leaf", { deleted: true, child_count: 0 }),
    ] as never,
    emptyText: "None",
  });
  app.use(router);
  const i18n = await createLocalization("en");
  app.provide("i18n", i18n);
  app.mount(host);
  expect(host.textContent).not.toContain("deleted secret");
  expect(host.textContent).not.toContain("removed secret");
  expect(host.querySelector('a[href="/comment/4"]')).toBeNull();
  expect(host.textContent).toContain("visible comment");
  expect(host.textContent).toContain(i18n.t("deleted"));
  expect(host.textContent).toContain(i18n.t("removed"));
  vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue({
    state: "success",
    data: { local_user_view: { person: { id: 4 }, local_user: {} } },
  } as never);
  await loadCurrentUser();
  await vi.waitFor(() =>
    expect(host.querySelector('a[href="/comment/4"]')).not.toBeNull(),
  );
  expect(host.textContent).not.toContain("deleted leaf");
  app.unmount();
  router.options.history.destroy();
});
