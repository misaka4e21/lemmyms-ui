import { afterEach, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import LoginReset from "./LoginReset.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("validates email and reports reset success and failure", async () => {
  const reset = vi
    .spyOn(lemmyApi, "resetPassword")
    .mockResolvedValueOnce({
      state: "failed",
      err: new Error("Reset failed"),
    } as never)
    .mockResolvedValueOnce({
      state: "success",
      data: { success: true },
    } as never);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/login_reset", component: LoginReset },
      { path: "/login", component: {} },
    ],
  });
  await router.push("/login_reset");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(LoginReset);
  app.use(router);
  app.provide("i18n", await createLocalization("en"));
  app.mount(host);
  const input = host.querySelector<HTMLInputElement>(
    'input[aria-label="Email"]',
  )!;
  const button = host.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  )!;
  const set = async (value: string) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
  };
  await set("invalid@");
  expect(button.disabled).toBe(true);
  host
    .querySelector("form")!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  expect(reset).not.toHaveBeenCalled();
  await set(" user@example.com ");
  expect(button.disabled).toBe(false);
  host
    .querySelector("form")!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await vi.waitFor(() =>
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Reset failed",
    ),
  );
  expect(reset).toHaveBeenCalledWith({ email: "user@example.com" });
  host
    .querySelector("form")!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await vi.waitFor(() =>
    expect(host.querySelector('[role="status"]')).not.toBeNull(),
  );
  app.unmount();
  router.options.history.destroy();
});
