import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _InputComponent as Input,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../services/session", async () => {
  const { ref } = await import("vue");
  return {
    currentUser: ref(),
    currentUserStatus: ref("authenticated"),
    updateCurrentUserSettings: vi.fn(),
  };
});

vi.mock("../services/confirmation", () => ({
  confirmWithVarlet: vi.fn(),
}));

import AdminUserDetail from "./AdminUserDetail.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { confirmWithVarlet } from "../services/confirmation";
import {
  currentUser,
  currentUserStatus,
  updateCurrentUserSettings,
} from "../services/session";

const success = <T>(data: T) => ({ state: "success", data }) as never;
const admin = {
  local_user_view: {
    person: { id: 1, name: "admin" },
    local_user: { admin: true },
  },
} as never;
const member = {
  local_user_view: {
    person: { id: 2, name: "member" },
    local_user: { admin: false },
  },
} as never;
const account = {
  person: {
    id: 11,
    name: "alice",
    display_name: "Alice",
    published_at: "2026-01-01T00:00:00Z",
    post_count: 3,
    comment_count: 5,
  },
  local_user: { id: 11, email: "alice@example.test", admin: false },
  banned: false,
};

function setSession(status: string, user?: unknown) {
  (currentUserStatus as unknown as { value: string }).value = status;
  (currentUser as unknown as { value: unknown }).value = user;
}

async function setInput(input: HTMLInputElement | undefined, value: string) {
  if (!input) return;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await nextTick();
}

describe("admin user detail", () => {
  beforeEach(() => {
    setSession("authenticated", admin);
    vi.mocked(confirmWithVarlet).mockReset();
    vi.mocked(updateCurrentUserSettings).mockClear();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  async function mount(data: unknown = { myUser: admin, user: account }) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/admin/users/:person_id",
          name: "admin-user",
          component: AdminUserDetail,
          meta: { routeData: { data } },
        },
        { path: "/admin", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/admin/users/11");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(AdminUserDetail);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-checkbox", Checkbox);
    app.component("var-input", Input);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);
    return { app, host, router };
  }

  it("renders account details and available actions", async () => {
    const { app, host, router } = await mount();

    expect(host.querySelector("#page-title")?.textContent).toContain("Alice");
    expect(host.textContent).toContain("alice@example.test");
    expect(host.textContent).toContain("Appoint as admin");
    expect(host.textContent).toContain("Ban");
    expect(host.textContent).toContain("Purge user");

    app.unmount();
    router.options.history.destroy();
  });

  it("changes administrator membership", async () => {
    const addAdmin = vi
      .spyOn(lemmyApi, "addAdmin")
      .mockResolvedValue(success({ admins: [] }));
    const { app, host, router } = await mount();

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Appoint as admin"))
      ?.click();
    await vi.waitFor(() =>
      expect(addAdmin).toHaveBeenCalledWith({ person_id: 11, added: true }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remove as admin"),
    );
    expect(host.textContent).toContain("Administrator membership updated.");

    app.unmount();
    router.options.history.destroy();
  });

  it("updates the current session when an administrator changes their own role", async () => {
    const selfAdmin = {
      local_user_view: {
        person: { id: 11, name: "alice" },
        local_user: { admin: true },
      },
    };
    const selfAccount = {
      ...account,
      person: { ...account.person, id: 11 },
      local_user: { ...account.local_user, admin: true },
    };
    setSession("authenticated", selfAdmin);
    const addAdmin = vi
      .spyOn(lemmyApi, "addAdmin")
      .mockResolvedValue(success({ admins: [] }));
    const { app, host, router } = await mount({
      myUser: selfAdmin,
      user: selfAccount,
    });

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Remove as admin"))
      ?.click();
    await vi.waitFor(() =>
      expect(addAdmin).toHaveBeenCalledWith({ person_id: 11, added: false }),
    );
    await vi.waitFor(() =>
      expect(updateCurrentUserSettings).toHaveBeenCalledWith({ admin: false }),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("bans a user with a reason and duration", async () => {
    const ban = vi.spyOn(lemmyApi, "banPerson").mockResolvedValue(
      success({
        person_view: {
          person: account.person,
          is_admin: false,
          banned: true,
          ban_expires_at: "2026-01-13T00:00:00Z",
        },
      }),
    );
    const { app, host, router } = await mount();
    const inputs = Array.from(host.querySelectorAll<HTMLInputElement>("input"));
    await setInput(
      inputs.find(input => input.inputMode !== "decimal"),
      "Repeated spam",
    );
    await setInput(
      inputs.find(input => input.inputMode === "decimal"),
      "3",
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Ban")
      ?.click();

    await vi.waitFor(() =>
      expect(ban).toHaveBeenCalledWith({
        person_id: 11,
        ban: true,
        reason: "Repeated spam",
        remove_or_restore_data: false,
        expires_at: expect.any(Number),
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Unban"));

    app.unmount();
    router.options.history.destroy();
  });

  it("purges a user after confirmation and returns to the user list", async () => {
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    const purge = vi
      .spyOn(lemmyApi, "purgePerson")
      .mockResolvedValue(success({ success: true }));
    const { app, host, router } = await mount();
    const inputs = Array.from(host.querySelectorAll<HTMLInputElement>("input"));
    const textInputs = inputs.filter(input => input.inputMode !== "decimal");
    await setInput(textInputs[textInputs.length - 1], "Duplicate account");
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Purge user"))
      ?.click();

    await vi.waitFor(() =>
      expect(purge).toHaveBeenCalledWith({
        person_id: 11,
        reason: "Duplicate account",
      }),
    );
    await vi.waitFor(() =>
      expect(router.currentRoute.value.fullPath).toBe("/admin?tab=users"),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("hides destructive actions for an administrator target", async () => {
    const target = {
      ...account,
      local_user: {
        ...account.local_user,
        admin: true,
      },
    };
    const { app, host, router } = await mount({ myUser: admin, user: target });

    expect(host.textContent).toContain("Remove as admin");
    expect(host.textContent).not.toContain("Purge user");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows an authorization state for a non-administrator", async () => {
    setSession("authenticated", member);
    const { app, host, router } = await mount({ myUser: member });

    expect(host.textContent).toContain("Not an admin.");
    expect(host.textContent).not.toContain("alice@example.test");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows a loading state while the account is unresolved", async () => {
    setSession("unknown", undefined);
    const { app, host, router } = await mount({});

    expect(host.textContent).toContain("Loading");
    expect(host.textContent).not.toContain("Not an admin.");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows an account lookup error instead of a non-administrator state", async () => {
    setSession("error", undefined);
    const { app, host, router } = await mount({});

    expect(host.textContent).toContain("Account status unavailable");
    expect(host.textContent).not.toContain("Not an admin.");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows a fallback when an administrator has no account data", async () => {
    const { app, host, router } = await mount({ myUser: admin });

    expect(host.textContent).toContain("Unable to load data.");

    app.unmount();
    router.options.history.destroy();
  });
});
