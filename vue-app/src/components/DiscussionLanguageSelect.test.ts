import { afterEach, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, ref } from "vue";
import DiscussionLanguageSelect from "./DiscussionLanguageSelect.vue";
import { createLocalization } from "../services/localization";

afterEach(() => {
  document.body.innerHTML = "";
});

it("summarizes selections and filters the dropdown without losing other selected languages", async () => {
  const selected = ref([1, 2, 3, 4]);
  const options = ["English", "Chinese", "French", "German", "Japanese"].map(
    (label, index) => ({ label, value: index + 1 }),
  );
  const app = createApp(
    defineComponent({
      setup: () => () =>
        h(DiscussionLanguageSelect, {
          label: "Discussion languages",
          modelValue: selected.value,
          options,
          "onUpdate:modelValue": (value: number[]) => {
            selected.value = value;
          },
        }),
    }),
  );
  app.provide("i18n", await createLocalization("en"));
  const host = document.createElement("div");
  document.body.append(host);
  app.mount(host);
  expect(host.querySelector(".language-summary")?.textContent).toBe("4 / 5");
  host.querySelector<HTMLButtonElement>(".language-trigger")!.click();
  const input = document.querySelector<HTMLInputElement>(
    '.language-menu input[aria-label="Search"]',
  )!;
  await vi.waitFor(() => expect(input).not.toBeNull());
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(input, "Japanese");
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await vi.waitFor(() =>
    expect(document.querySelectorAll(".language-option")).toHaveLength(1),
  );
  (
    document.querySelector(".language-option [role=checkbox]") as HTMLElement
  ).click();
  await vi.waitFor(() => expect(selected.value).toEqual([1, 2, 3, 4, 5]));
  expect(host.querySelector(".language-summary")?.textContent).toBe("All (5)");
  const clear = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      ".language-bulk-actions button",
    ),
  ).find(button => button.textContent?.trim() === "None");
  clear?.click();
  await vi.waitFor(() => expect(selected.value).toEqual([]));
  const all = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      ".language-bulk-actions button",
    ),
  ).find(button => button.textContent?.trim() === "All");
  all?.click();
  await vi.waitFor(() => expect(selected.value).toEqual([1, 2, 3, 4, 5]));
  app.unmount();
});
