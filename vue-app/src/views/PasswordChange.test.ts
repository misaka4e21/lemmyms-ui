import { afterEach, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import PasswordChange from "./PasswordChange.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("rejects invalid submissions and handles reset failures and success", async () => {
  const change = vi
    .spyOn(lemmyApi, "changePasswordAfterReset")
    .mockResolvedValueOnce({
      state: "failed",
      err: new Error("Reset denied"),
    } as never)
    .mockResolvedValueOnce({
      state: "success",
      data: { success: true },
    } as never);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/password_change/:token", component: PasswordChange },
      { path: "/login", component: {} },
    ],
  });
  await router.push("/password_change/reset-token");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(PasswordChange);
  app.use(router);
  app.provide("i18n", await createLocalization("en"));
  app.mount(host);
  const form = host.querySelector("form")!;
  const submit = () =>
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  submit();
  expect(change).not.toHaveBeenCalled();
  const set = async (label: string, value: string) => {
    const input = host.querySelector<HTMLInputElement>(
      `input[type="password"][aria-label="${label}"]`,
    )!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
  };
  await set("New password", "password123");
  await set("Verify password", "different");
  submit();
  expect(change).not.toHaveBeenCalled();
  await set("Verify password", "password123");
  submit();
  submit();
  await vi.waitFor(() =>
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Reset denied",
    ),
  );
  expect(change).toHaveBeenCalledOnce();
  expect(change).toHaveBeenCalledWith({
    token: "reset-token",
    password: "password123",
    password_verify: "password123",
  });
  submit();
  await vi.waitFor(() => expect(router.currentRoute.value.path).toBe("/login"));
  app.unmount();
  router.options.history.destroy();
});
