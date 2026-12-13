import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _IconComponent as Icon,
  _InputComponent as Input,
  _SpaceComponent as Space,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../services/session", async () => {
  const { ref } = await import("vue");
  return {
    currentUser: ref(),
    currentUserStatus: ref("authenticated"),
    clearSession: vi.fn(),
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
  clearSession,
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
const accountSecurity = {
  user: account,
  totp_2fa_enabled: true,
  email_verified: true,
  accepted_application: false,
  registration_ip: "203.0.113.4",
  last_ip: "203.0.113.9",
  ip_history: [
    {
      ip_address: "203.0.113.9",
      first_seen_at: "2026-01-01T00:00:00Z",
      last_seen_at: "2026-01-02T00:00:00Z",
    },
  ],
  sessions: [
    {
      published_at: "2026-01-02T00:00:00Z",
      ip: "203.0.113.9",
      user_agent: "Test browser",
    },
  ],
};
const bob = { person: { id: 12, name: "bob", display_name: "Bob" } } as never;
const carol = { person: { id: 13, name: "carol" } } as never;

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
    vi.mocked(clearSession).mockClear();
    vi.spyOn(lemmyApi, "adminGetUserSecurity").mockResolvedValue(
      success(accountSecurity),
    );
    vi.spyOn(lemmyApi, "adminSameIp").mockResolvedValue(
      success({ users: [], total: 0 }),
    );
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
        { path: "/login", component: { template: "<div />" } },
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
    app.component("var-icon", Icon);
    app.component("var-input", Input);
    app.component("var-space", Space);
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

  it("renders the account security summary", async () => {
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("203.0.113.4"));
    expect(host.textContent).toContain("203.0.113.4");
    expect(host.textContent).toContain("203.0.113.9");
    expect(host.textContent).toContain("Test browser");
    expect(host.textContent).toContain("Two-factor");
    expect(host.textContent).toContain("Email verified");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows unavailable addresses and empty security lists", async () => {
    vi.mocked(lemmyApi.adminGetUserSecurity).mockResolvedValue(
      success({
        ...accountSecurity,
        registration_ip: undefined,
        last_ip: undefined,
        ip_history: [],
        sessions: [],
      }),
    );
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("No IP history."),
    );
    expect(host.textContent).toContain("No sessions.");
    expect(host.textContent).toContain("Unavailable");

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the account details when the security summary fails", async () => {
    vi.mocked(lemmyApi.adminGetUserSecurity).mockResolvedValue({
      state: "failed",
      err: new Error("Security unavailable"),
    } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Security unavailable",
      ),
    );
    expect(host.textContent).toContain("alice@example.test");

    app.unmount();
    router.options.history.destroy();
  });

  it("revokes another account's sessions after confirmation", async () => {
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    const logout = vi
      .spyOn(lemmyApi, "adminLogoutUser")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Revoke all sessions"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Revoke all sessions"))
      ?.click();
    await vi.waitFor(() => expect(logout).toHaveBeenCalledWith(11));
    await vi.waitFor(() =>
      expect(host.textContent).toContain("All sessions revoked."),
    );
    expect(clearSession).not.toHaveBeenCalled();

    app.unmount();
    router.options.history.destroy();
  });

  it("revokes the current account's sessions and signs out", async () => {
    const selfAdmin = {
      local_user_view: {
        person: { id: 11, name: "alice" },
        local_user: { admin: true },
      },
    };
    const selfAccount = {
      ...account,
      local_user: { ...account.local_user, admin: true },
    };
    setSession("authenticated", selfAdmin);
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    vi.spyOn(lemmyApi, "adminLogoutUser").mockResolvedValue(success({}));
    const { app, host, router } = await mount({
      myUser: selfAdmin,
      user: selfAccount,
    });

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Revoke all sessions"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Revoke all sessions"))
      ?.click();
    await vi.waitFor(() => expect(clearSession).toHaveBeenCalledOnce());
    await vi.waitFor(() =>
      expect(router.currentRoute.value.path).toBe("/login"),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("cancels session revocation without a request", async () => {
    vi.mocked(confirmWithVarlet).mockResolvedValue(false);
    const logout = vi.spyOn(lemmyApi, "adminLogoutUser");
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Revoke all sessions"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Revoke all sessions"))
      ?.click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(logout).not.toHaveBeenCalled();

    app.unmount();
    router.options.history.destroy();
  });

  it("shows a session revocation error", async () => {
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    vi.spyOn(lemmyApi, "adminLogoutUser").mockResolvedValue({
      state: "failed",
      err: new Error("Not higher admin"),
    } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Revoke all sessions"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Revoke all sessions"))
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Not higher admin",
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("disables TOTP and hides the action", async () => {
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    const disable = vi
      .spyOn(lemmyApi, "adminDisableUserTotp")
      .mockResolvedValue(success({}));
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Disable two-factor authentication"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button =>
        button.textContent?.includes("Disable two-factor authentication"),
      )
      ?.click();
    await vi.waitFor(() => expect(disable).toHaveBeenCalledWith(11));
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Two-factor authentication disabled."),
    );
    expect(
      Array.from(host.querySelectorAll("button")).some(button =>
        button.textContent?.includes("Disable two-factor authentication"),
      ),
    ).toBe(false);

    app.unmount();
    router.options.history.destroy();
  });

  it("hides the TOTP action when TOTP is already disabled", async () => {
    vi.mocked(lemmyApi.adminGetUserSecurity).mockResolvedValue(
      success({ ...accountSecurity, totp_2fa_enabled: false }),
    );
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Account security"),
    );
    expect(host.textContent).not.toContain("Disable two-factor authentication");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows a TOTP error and keeps the action", async () => {
    vi.mocked(confirmWithVarlet).mockResolvedValue(true);
    vi.spyOn(lemmyApi, "adminDisableUserTotp").mockResolvedValue({
      state: "failed",
      err: new Error("TOTP reset denied"),
    } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain("Disable two-factor authentication"),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button =>
        button.textContent?.includes("Disable two-factor authentication"),
      )
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "TOTP reset denied",
      ),
    );
    expect(host.textContent).toContain("Disable two-factor authentication");

    app.unmount();
    router.options.history.destroy();
  });

  it("lists same-IP accounts and paginates", async () => {
    const sameIp = vi
      .spyOn(lemmyApi, "adminSameIp")
      .mockResolvedValueOnce(
        success({ users: [bob], total: 2, next_page: "next-page" }),
      )
      .mockResolvedValueOnce(
        success({ users: [carol], total: 2, prev_page: "prev-page" }),
      );
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("Bob"));
    expect(host.textContent).toContain("Total accounts: 2");
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(sameIp).toHaveBeenLastCalledWith(11, {
        page_cursor: "next-page",
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("carol"));

    app.unmount();
    router.options.history.destroy();
  });

  it("shows an empty same-IP state and a user list link", async () => {
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.textContent).toContain(
        "No other accounts share this address.",
      ),
    );
    const link = Array.from(host.querySelectorAll("a")).find(anchor =>
      anchor.textContent?.includes("View in user list"),
    );
    expect(link?.getAttribute("href")).toContain("same_ip_person_id=11");
    expect(link?.getAttribute("href")).toContain("same_ip_name=alice");

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the account details when the same-IP request fails", async () => {
    vi.mocked(lemmyApi.adminSameIp).mockResolvedValue({
      state: "failed",
      err: new Error("Same IP failed"),
    } as never);
    const { app, host, router } = await mount();

    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Same IP failed",
      ),
    );
    expect(host.textContent).toContain("alice@example.test");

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
