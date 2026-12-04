import { expect, it } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import UserAvatar from "./UserAvatar.vue";

it("falls back to the initial after an image fails and retries a changed URL", async () => {
  const src = ref("https://example.test/missing.png");
  const app = createApp({
    render: () =>
      h(UserAvatar, { src: src.value, text: "alice", size: "normal" }),
  });
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  const image = host.querySelector("img")!;
  expect(image).not.toBeNull();
  image.dispatchEvent(new Event("error"));
  await nextTick();
  expect(host.querySelector("img")).toBeNull();
  expect(host.textContent).toContain("A");
  src.value = "https://example.test/other.png";
  await nextTick();
  expect(host.querySelector("img")?.getAttribute("src")).toBe(src.value);
  app.unmount();
  host.remove();
});
