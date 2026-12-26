import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, ref } from "vue";

import { useAdminSettings } from "./useAdminSettings";
import { createLocalization } from "../../services/localization";
import { lemmyApi } from "../../services/api";
import type { AdminData } from "./types";

const success = <T>(data: T) => ({ state: "success", data }) as never;

const instance = (id: number, domain: string) => ({
  instance: { id, domain },
  blocked: false,
  allowed: false,
});

async function createSettings() {
  const data = ref<AdminData | undefined>(undefined);
  let handle!: ReturnType<typeof useAdminSettings>;
  const Host = defineComponent({
    setup() {
      handle = useAdminSettings(data);
      return () => null;
    },
  });
  const app = createApp(Host);
  app.provide("i18n", await createLocalization("en"));
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  return {
    app,
    state: handle.state,
    api: handle.api,
    cleanup() {
      app.unmount();
      document.body.innerHTML = "";
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("useAdminSettings instance pagination", () => {
  it("loads instance pages through the shared cursor state", async () => {
    const getInstances = vi
      .spyOn(lemmyApi, "getFederatedInstances")
      .mockResolvedValueOnce(
        success({ items: [instance(1, "one.example")], next_page: "next" }),
      )
      .mockResolvedValueOnce(
        success({ items: [instance(2, "two.example")], prev_page: "first" }),
      );
    const { state, api, cleanup } = await createSettings();

    await api.changeInstancesPage(undefined);
    expect(getInstances).toHaveBeenLastCalledWith({
      kind: "all",
      domain_filter: undefined,
      page_cursor: undefined,
      limit: 20,
    });
    expect(state.instances.map(item => item.instance.domain)).toEqual([
      "one.example",
    ]);
    expect(state.instancesNextPage).toBe("next");
    expect(state.instancesLoading).toBe(false);

    await api.changeInstancesPage("next");
    expect(state.instances.map(item => item.instance.domain)).toEqual([
      "two.example",
    ]);
    expect(state.instancesCursor).toBe("next");
    expect(state.instancesError).toBe("");
    cleanup();
  });

  it("appends pages without duplicates and keeps loaded rows on failure", async () => {
    const getInstances = vi
      .spyOn(lemmyApi, "getFederatedInstances")
      .mockResolvedValueOnce(
        success({
          items: [instance(1, "one.example"), instance(2, "two.example")],
          next_page: "next",
        }),
      )
      .mockRejectedValueOnce(new Error("Instances failed"))
      .mockResolvedValueOnce(
        success({
          items: [instance(2, "two.example"), instance(3, "three.example")],
        }),
      );
    const { state, api, cleanup } = await createSettings();

    await api.changeInstancesPage(undefined);
    await api.changeInstancesPage("next", { append: true });
    expect(state.instancesError).toContain("Instances failed");
    expect(state.instances.map(item => item.instance.domain)).toEqual([
      "one.example",
      "two.example",
    ]);

    await api.retryInstances();
    expect(getInstances).toHaveBeenLastCalledWith(
      expect.objectContaining({ page_cursor: "next" }),
    );
    expect(state.instancesError).toBe("");
    expect(state.instances.map(item => item.instance.domain)).toEqual([
      "one.example",
      "two.example",
      "three.example",
    ]);
    cleanup();
  });

  it("ignores a stale instance response", async () => {
    let resolveStale!: (value: unknown) => void;
    const stale = new Promise(resolve => {
      resolveStale = resolve;
    });
    const getInstances = vi
      .spyOn(lemmyApi, "getFederatedInstances")
      .mockResolvedValueOnce(
        success({ items: [instance(1, "one.example")], next_page: "next" }),
      )
      .mockImplementationOnce(() => stale as never)
      .mockResolvedValueOnce(
        success({ items: [instance(3, "three.example")] }),
      );
    const { state, api, cleanup } = await createSettings();

    await api.changeInstancesPage(undefined);
    const staleLoad = api.changeInstancesPage("next");
    const currentLoad = api.changeInstancesPage("newer");
    resolveStale(
      success({ items: [instance(2, "stale.example")], next_page: "later" }),
    );
    await staleLoad;
    await currentLoad;
    expect(state.instances.map(item => item.instance.domain)).toEqual([
      "three.example",
    ]);
    expect(state.instancesCursor).toBe("newer");
    cleanup();
  });
});
