import { describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import TimeRangeFilter from "./TimeRangeFilter.vue";
import { createLocalization } from "../services/localization";

describe("time range filter", () => {
  it("submits a custom interval", async () => {
    const changed = vi.fn();
    const app = createApp(TimeRangeFilter, {
      modelValue: "0days",
      "onUpdate:modelValue": changed,
    });
    app.provide("i18n", await createLocalization("en"));
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    host.querySelector<HTMLButtonElement>("button")?.click();
    await vi.waitFor(() =>
      expect(host.querySelector(".custom-range")).not.toBeNull(),
    );
    const input = host.querySelector<HTMLInputElement>(".custom-range input");
    expect(input).not.toBeNull();
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(input, "7");
    input?.dispatchEvent(new Event("input", { bubbles: true }));
    host.querySelector<HTMLButtonElement>(".custom-range button")?.click();
    await vi.waitFor(() => expect(changed).toHaveBeenCalledWith("7days"));
    app.unmount();
    host.remove();
  });
});
