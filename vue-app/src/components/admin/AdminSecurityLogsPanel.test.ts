import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _IconComponent as Icon,
  _InputComponent as Input,
  _ListComponent as List,
  _LoadingComponent as Loading,
  _OptionComponent as Option,
  _SelectComponent as Select,
  _SpaceComponent as Space,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../../services/adminSecurity", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/adminSecurity")>();
  return {
    ...actual,
    listSecurityLogs: vi.fn(),
  };
});

import AdminSecurityLogsPanel from "./AdminSecurityLogsPanel.vue";
import { createLocalization } from "../../services/localization";
import {
  listSecurityLogs,
  type AdminActionLogView,
} from "../../services/adminSecurity";

const logEntry = {
  id: 7,
  actor_name: "admin",
  action: "logout_user",
  target_name: "target",
  reason: "cleanup",
  ip_address: "192.0.2.10",
  created_at: "2026-01-02T00:00:00Z",
} as unknown as AdminActionLogView;

const laterEntry = {
  ...logEntry,
  id: 8,
  actor_name: "other-admin",
} as unknown as AdminActionLogView;

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(listSecurityLogs).mockReset();
});

async function mount() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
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
  const app = createApp(AdminSecurityLogsPanel);
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-icon", Icon);
  app.component("var-input", Input);
  app.component("var-list", List);
  app.component("var-loading", Loading);
  app.component("var-option", Option);
  app.component("var-select", Select);
  app.component("var-space", Space);
  app.provide("i18n", await createLocalization("en"));
  app.use(router);
  app.mount(host);
  return { app, host, router };
}

describe("admin security logs panel pagination", () => {
  it("keeps rows visible while the next page is pending and locks the controls", async () => {
    let resolveNext!: (value: { items: AdminActionLogView[] }) => void;
    vi.mocked(listSecurityLogs)
      .mockResolvedValueOnce({
        items: [logEntry],
        next_page: "next-page",
      })
      .mockReturnValueOnce(
        new Promise(resolve => {
          resolveNext = resolve;
        }),
      );
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("admin"));
    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    next()?.click();
    await vi.waitFor(() =>
      expect(listSecurityLogs).toHaveBeenLastCalledWith({
        target_person_id: undefined,
        action: undefined,
        page_cursor: "next-page",
        limit: 20,
      }),
    );
    expect(next()?.disabled).toBe(true);
    expect(host.textContent).toContain("admin");

    resolveNext({ items: [laterEntry] });
    await vi.waitFor(() => expect(host.textContent).toContain("other-admin"));
    expect(next()).toBeNull();

    app.unmount();
    router.options.history.destroy();
  });

  it("ignores a stale page response after a newer request", async () => {
    let resolveStale!: (value: { items: AdminActionLogView[] }) => void;
    vi.mocked(listSecurityLogs)
      .mockResolvedValueOnce({
        items: [logEntry],
        next_page: "next-page",
      })
      .mockReturnValueOnce(
        new Promise(resolve => {
          resolveStale = resolve;
        }),
      )
      .mockResolvedValueOnce({ items: [laterEntry] });
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("admin"));
    const pagination = () =>
      host.querySelector<
        HTMLElement & {
          __vueParentComponent?: {
            emit: (event: string, ...args: unknown[]) => void;
          };
        }
      >(".pagination");
    await vi.waitFor(() => expect(pagination()).not.toBeNull());
    pagination()?.__vueParentComponent?.emit("change", "next-page");
    await vi.waitFor(() => expect(listSecurityLogs).toHaveBeenCalledTimes(2));
    pagination()?.__vueParentComponent?.emit("change", "newer-page");
    await vi.waitFor(() => expect(host.textContent).toContain("other-admin"));

    resolveStale({ items: [{ ...logEntry, id: 99, reason: "stale" }] });
    await Promise.resolve();
    await Promise.resolve();
    expect(host.textContent).not.toContain("stale");
    expect(host.querySelector(".security-log-list")?.children).toHaveLength(1);

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the current page when the next page fails and retries inline", async () => {
    vi.mocked(listSecurityLogs)
      .mockResolvedValueOnce({
        items: [logEntry],
        next_page: "next-page",
      })
      .mockRejectedValueOnce(new Error("Security log failed"))
      .mockResolvedValueOnce({ items: [laterEntry] });
    const { app, host, router } = await mount();

    await vi.waitFor(() => expect(host.textContent).toContain("admin"));
    host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Security log failed",
      ),
    );
    expect(host.textContent).toContain("admin");

    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await vi.waitFor(() =>
      expect(listSecurityLogs).toHaveBeenLastCalledWith({
        target_person_id: undefined,
        action: undefined,
        page_cursor: "next-page",
        limit: 20,
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("other-admin"));
    expect(host.textContent).not.toContain('reason: "cleanup"');

    app.unmount();
    router.options.history.destroy();
  });
});
