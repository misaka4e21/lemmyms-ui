import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick, reactive } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _IconComponent as Icon,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
  _SpaceComponent as Space,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../../services/confirmation", () => ({
  confirmWithVarlet: vi.fn().mockResolvedValue(true),
}));

vi.mock("../../services/adminSecurity", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/adminSecurity")>();
  return {
    ...actual,
    listScreenedIps: vi.fn(),
    createScreenedIp: vi.fn(),
    editScreenedIp: vi.fn(),
    deleteScreenedIp: vi.fn(),
    listSecurityLogs: vi.fn(),
  };
});

import AdminSecurityPanel from "./AdminSecurityPanel.vue";
import AdminScreenedIpsPanel from "./AdminScreenedIpsPanel.vue";
import AdminSecurityLogsPanel from "./AdminSecurityLogsPanel.vue";
import { createLocalization } from "../../services/localization";
import {
  createScreenedIp,
  deleteScreenedIp,
  editScreenedIp,
  listScreenedIps,
  listSecurityLogs,
} from "../../services/adminSecurity";
import { confirmWithVarlet } from "../../services/confirmation";

const rule = {
  id: 4,
  ip_address: "203.0.113.0/24",
  action: "block" as const,
  match_count: 2,
  last_match_at: "2026-01-02T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
};
const logEntry = {
  id: 7,
  local_site_id: 1,
  actor_person_id: 1,
  actor_name: "admin",
  action: "logout_user" as const,
  details: {},
  created_at: "2026-01-02T00:00:00Z",
};

async function setInput(input: HTMLInputElement | undefined, value: string) {
  if (!input) return;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await nextTick();
}

function selectValue(host: HTMLElement, selector: string, value: string) {
  const element = host.querySelector<
    HTMLElement & {
      __vueParentComponent?: {
        emit: (event: string, value: unknown) => void;
      };
    }
  >(selector);
  element?.__vueParentComponent?.emit("update:modelValue", value);
}

async function mount(component: unknown, props: Record<string, unknown> = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: { template: "<div />" } },
      { path: "/admin", component: { template: "<div />" } },
      {
        path: "/admin/users/:person_id",
        name: "admin-user",
        component: { template: "<div />" },
      },
    ],
  });
  await router.push("/admin");
  await router.isReady();
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(component as never, props);
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-checkbox", Checkbox);
  app.component("var-icon", Icon);
  app.component("var-input", Input);
  app.component("var-option", Option);
  app.component("var-select", Select);
  app.component("var-space", Space);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  app.mount(host);
  return { app, host, router };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(confirmWithVarlet).mockResolvedValue(true);
  vi.mocked(listScreenedIps).mockReset();
  vi.mocked(createScreenedIp).mockReset();
  vi.mocked(editScreenedIp).mockReset();
  vi.mocked(deleteScreenedIp).mockReset();
  vi.mocked(listSecurityLogs).mockReset();
});

describe("admin security panels", () => {
  it("saves the site IP policy through the settings action", async () => {
    const saveSite = vi.fn().mockResolvedValue(undefined);
    const settings = reactive({
      busy: false,
      error: "",
      notice: "",
      form: {
        ip_history_limit: 10,
        admin_ip_allowlist_enabled: false,
      },
    });
    vi.mocked(listScreenedIps).mockResolvedValue([]);
    vi.mocked(listSecurityLogs).mockResolvedValue({ items: [] });
    const { app, host, router } = await mount(AdminSecurityPanel, {
      settings,
      api: { saveSite },
    });

    expect(host.textContent).toContain("Site IP policy");
    host
      .querySelector("#site-ip-policy form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(saveSite).toHaveBeenCalledOnce());
    expect(settings.form.ip_history_limit).toBe(10);
    expect(settings.form.admin_ip_allowlist_enabled).toBe(false);

    app.unmount();
    router.options.history.destroy();
  });

  it("creates, edits and deletes screened IP rules", async () => {
    vi.mocked(listScreenedIps).mockResolvedValue([rule]);
    vi.mocked(createScreenedIp).mockResolvedValue(rule);
    vi.mocked(editScreenedIp).mockResolvedValue(rule);
    vi.mocked(deleteScreenedIp).mockResolvedValue(undefined);
    const { app, host, router } = await mount(AdminScreenedIpsPanel);

    await vi.waitFor(() =>
      expect(host.textContent).toContain("203.0.113.0/24"),
    );
    await setInput(
      host.querySelector<HTMLInputElement>(".rule-form input") ?? undefined,
      "198.51.100.0/24",
    );
    host
      .querySelector(".rule-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(createScreenedIp).toHaveBeenCalledWith({
        ip_address: "198.51.100.0/24",
        action: "block",
      }),
    );
    const editButton = () =>
      Array.from(host.querySelectorAll("button")).find(
        button => button.textContent?.trim() === "Edit",
      );
    await vi.waitFor(() => expect(editButton()?.disabled).toBe(false));
    editButton()?.click();
    host
      .querySelector(".rule-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(editScreenedIp).toHaveBeenCalledWith(4, {
        ip_address: "203.0.113.0/24",
        action: "block",
      }),
    );
    await vi.waitFor(() => expect(editButton()?.disabled).toBe(false));

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Delete")
      ?.click();
    await vi.waitFor(() => expect(deleteScreenedIp).toHaveBeenCalledWith(4));

    app.unmount();
    router.options.history.destroy();
  });

  it("shows duplicate and last administrator-allow rule errors", async () => {
    vi.mocked(listScreenedIps).mockResolvedValue([rule]);
    vi.mocked(createScreenedIp).mockRejectedValue(new Error("Duplicate rule"));
    vi.mocked(deleteScreenedIp).mockRejectedValue(
      new Error("Last allow_admin rule"),
    );
    const { app, host, router } = await mount(AdminScreenedIpsPanel);

    await vi.waitFor(() =>
      expect(host.textContent).toContain("203.0.113.0/24"),
    );
    await setInput(
      host.querySelector<HTMLInputElement>(".rule-form input") ?? undefined,
      "203.0.113.0/24",
    );
    host
      .querySelector(".rule-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Duplicate rule",
      ),
    );

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.trim() === "Delete")
      ?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Last allow_admin rule",
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("filters and paginates the security log", async () => {
    vi.mocked(listSecurityLogs)
      .mockResolvedValueOnce({
        items: [logEntry],
        next_page: "next-page",
      })
      .mockResolvedValueOnce({
        items: [logEntry],
        next_page: "next-page",
      })
      .mockResolvedValueOnce({ items: [] });
    const { app, host, router } = await mount(AdminSecurityLogsPanel);

    await vi.waitFor(() => expect(host.textContent).toContain("admin"));
    expect(host.textContent).toContain("Unavailable");
    await setInput(
      host.querySelector<HTMLInputElement>(".security-log-target input") ??
        undefined,
      "11",
    );
    selectValue(host, ".security-log-action", "logout_user");
    host
      .querySelector(".policy-form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(listSecurityLogs).toHaveBeenLastCalledWith({
        target_person_id: 11,
        action: "logout_user",
        page_cursor: undefined,
        limit: 20,
      }),
    );

    const nextButton = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    await vi.waitFor(() => expect(nextButton()?.disabled).toBe(false));
    nextButton()?.click();
    await vi.waitFor(() =>
      expect(listSecurityLogs).toHaveBeenLastCalledWith({
        target_person_id: 11,
        action: "logout_user",
        page_cursor: "next-page",
        limit: 20,
      }),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("shows a security log error", async () => {
    vi.mocked(listSecurityLogs).mockRejectedValue(new Error("Log failed"));
    const { app, host, router } = await mount(AdminSecurityLogsPanel);

    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Log failed",
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
