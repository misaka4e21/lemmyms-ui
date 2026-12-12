import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import {
  _ButtonComponent as Button,
  _InputComponent as Input,
  _IconComponent as Icon,
  _LoadingComponent as Loading,
  _MenuComponent as Menu,
  _BadgeComponent as Badge,
  _ListComponent as List,
  _CellComponent as Cell,
  _AvatarComponent as Avatar,
  _SelectComponent as Select,
  _OptionComponent as Option,
} from "@varlet/ui";

import AppTopbar from "./AppTopbar.vue";
import { createLocalization } from "../../services/localization";

async function mountTopbar(overrides: Record<string, unknown> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/", component: { template: "<div />" } }],
  });
  await router.push("/");
  await router.isReady();
  const host = document.createElement("div");
  document.body.append(host);
  const onCreate = vi.fn();
  const onSearch = vi.fn();
  const onLogin = vi.fn();
  const app = createApp(AppTopbar, {
    brandName: "Example",
    unreadCount: 0,
    status: "authenticated",
    account: { name: "alice" },
    invitationCount: 0,
    language: "en-US",
    languageOptions: [{ label: "English", value: "en-US" }],
    onCreate,
    onSearch,
    onLogin,
    ...overrides,
  });
  app.component("var-button", Button);
  app.component("var-input", Input);
  app.component("var-icon", Icon);
  app.component("var-loading", Loading);
  app.component("var-menu", Menu);
  app.component("var-badge", Badge);
  app.component("var-list", List);
  app.component("var-cell", Cell);
  app.component("var-avatar", Avatar);
  app.component("var-select", Select);
  app.component("var-option", Option);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  app.mount(host);
  await nextTick();
  return { app, host, router, onCreate, onSearch, onLogin };
}

describe("application top bar", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("submits search and exposes one create action", async () => {
    const { app, host, router, onCreate, onSearch } = await mountTopbar();

    const createButton = host.querySelector<HTMLButtonElement>(
      ".create-post-button",
    );
    expect(createButton).not.toBeNull();
    expect(host.querySelectorAll(".create-post-button")).toHaveLength(1);
    createButton?.click();
    expect(onCreate).toHaveBeenCalledOnce();

    const input = host.querySelector<HTMLInputElement>("input");
    if (input) {
      input.value = "lemmy";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await nextTick();
    expect(onSearch).toHaveBeenCalledWith("lemmy");

    host.querySelector<HTMLButtonElement>(".account-button")?.click();
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("Notifications"),
    );
    expect(document.body.textContent).toContain("Community invitations");
    expect(document.body.textContent).toContain("Settings");
    expect(document.body.textContent).toContain("Logout");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows the login action without a create action when signed out", async () => {
    const { app, host, router, onLogin } = await mountTopbar({
      account: undefined,
      status: "anonymous",
    });

    expect(host.querySelector(".create-post-button")).toBeNull();
    const login = host.querySelector<HTMLButtonElement>(".login-button");
    expect(login).not.toBeNull();
    login?.click();
    expect(onLogin).toHaveBeenCalledOnce();

    app.unmount();
    router.options.history.destroy();
  });
});
