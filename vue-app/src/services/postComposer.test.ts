import { afterEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import {
  openPostComposer,
  postComposer,
  retryPostComposer,
} from "./postComposer";
import { validateSession } from "./session";
import { loadPostCreateOptions } from "./routeLoaders";

vi.mock("./session", () => ({
  validateSession: vi.fn().mockResolvedValue(true),
}));
vi.mock("./routeLoaders", () => ({ loadPostCreateOptions: vi.fn() }));
afterEach(() => {
  postComposer.value = undefined;
  vi.clearAllMocks();
});
function currentComposer() {
  return postComposer.value;
}

it("keeps the current route and existing draft when another context is requested", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/create_post", component: {} },
    ],
  });
  await router.push("/");
  vi.mocked(validateSession).mockResolvedValue(true);
  vi.mocked(loadPostCreateOptions).mockResolvedValue({
    site: {},
    myUser: {},
  } as never);
  await openPostComposer(router, { communityId: 7 });
  expect(router.currentRoute.value.path).toBe("/");
  expect(
    vi.mocked(loadPostCreateOptions).mock.calls[0][0].query.communityId,
  ).toBe("7");
  const draft = postComposer.value?.data;
  await openPostComposer(router, { crossPostId: 9 });
  expect(postComposer.value?.data).toBe(draft);
  expect(postComposer.value?.differentContext).toBe(true);
  expect(loadPostCreateOptions).toHaveBeenCalledOnce();
  router.options.history.destroy();
});

it("ignores a late response from a discarded editor", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/create_post", component: {} },
    ],
  });
  await router.push("/");
  let resolve!: (value: never) => void;
  vi.mocked(validateSession).mockResolvedValue(true);
  vi.mocked(loadPostCreateOptions).mockReturnValueOnce(
    new Promise(done => {
      resolve = done;
    }),
  );
  const first = openPostComposer(router);
  await vi.waitFor(() => expect(postComposer.value?.loading).toBe(true));
  postComposer.value = undefined;
  vi.mocked(loadPostCreateOptions).mockResolvedValueOnce({
    site: { marker: "new" },
    myUser: {},
  } as never);
  await openPostComposer(router, { communityId: 7 });
  resolve({ site: { marker: "old" }, myUser: {} } as never);
  await first;
  expect(currentComposer()?.data?.site).toEqual({ marker: "new" });
  router.options.history.destroy();
});

it("passes cross-post context and exposes loader errors for retry", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/create_post", component: {} },
    ],
  });
  await router.push("/");
  vi.mocked(validateSession).mockResolvedValue(true);
  vi.mocked(loadPostCreateOptions).mockRejectedValueOnce(
    new Error("Unable to load source"),
  );
  await openPostComposer(router, { crossPostId: 9 });
  expect(
    vi.mocked(loadPostCreateOptions).mock.calls[0][0].query.crossPostId,
  ).toBe("9");
  expect(postComposer.value).toMatchObject({
    loading: false,
    error: "Unable to load source",
  });
  vi.mocked(loadPostCreateOptions).mockResolvedValueOnce({
    site: { marker: "retried" },
    myUser: {},
  } as never);
  await retryPostComposer(router);
  expect(
    vi.mocked(loadPostCreateOptions).mock.calls[1][0].query.crossPostId,
  ).toBe("9");
  expect(postComposer.value).toMatchObject({
    loading: false,
    error: undefined,
    data: { site: { marker: "retried" } },
  });
  router.options.history.destroy();
});

it("sends signed-out users to login without opening the editor", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/login", name: "login", component: {} },
    ],
  });
  await router.push("/");
  vi.mocked(validateSession).mockResolvedValueOnce(false);
  await openPostComposer(router);
  expect(router.currentRoute.value.fullPath).toBe("/login?prev=/");
  expect(postComposer.value).toBeUndefined();
  router.options.history.destroy();
});

it("does not replace a draft when two launch requests validate concurrently", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: {} },
      { path: "/create_post", component: {} },
    ],
  });
  await router.push("/");
  let authenticate!: (result: boolean) => void;
  const pending = new Promise<boolean>(resolve => {
    authenticate = resolve;
  });
  vi.mocked(validateSession).mockReturnValue(pending);
  vi.mocked(loadPostCreateOptions).mockResolvedValue({
    site: {},
    myUser: {},
  } as never);
  const first = openPostComposer(router, { communityId: 7 });
  const second = openPostComposer(router, { crossPostId: 9 });
  authenticate(true);
  await Promise.all([first, second]);
  expect(loadPostCreateOptions).toHaveBeenCalledOnce();
  expect(postComposer.value?.differentContext).toBe(true);
  router.options.history.destroy();
});
