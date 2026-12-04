import { afterEach, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import PostComposer from "./PostComposer.vue";
import { postComposer } from "../services/postComposer";
import { createLocalization } from "../services/localization";

vi.mock("../views/PostForm.vue", () => ({
  default: defineComponent({
    emits: ["created"],
    setup(_props, { emit }) {
      const text = ref("");
      return () =>
        h("div", [
          h("input", {
            value: text.value,
            onInput: (event: Event) =>
              (text.value = (event.target as HTMLInputElement).value),
          }),
          h("button", { onClick: () => emit("created", 42) }, "Publish"),
        ]);
    },
  }),
}));
afterEach(() => {
  postComposer.value = undefined;
  document.body.innerHTML = "";
});

it("keeps the editor mounted while minimized and opens the published post", async () => {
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
    data: { site: {}, myUser: {} } as never,
  };
  const app = createApp(PostComposer);
  app.use(router);
  app.provide("i18n", await createLocalization("en"));
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  const input = host.querySelector<HTMLInputElement>("input")!;
  input.value = "Draft title";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  host
    .querySelector<HTMLButtonElement>('button[aria-label="Minimize"]')!
    .click();
  await nextTick();
  expect(host.querySelector<HTMLInputElement>("input")?.value).toBe(
    "Draft title",
  );
  host.querySelector<HTMLButtonElement>('button[aria-label="Expand"]')!.click();
  await nextTick();
  Array.from(host.querySelectorAll("button"))
    .find(button => button.textContent === "Publish")!
    .click();
  await vi.waitFor(() =>
    expect(router.currentRoute.value.path).toBe("/post/42"),
  );
  expect(postComposer.value).toBeUndefined();
  app.unmount();
  router.options.history.destroy();
});
