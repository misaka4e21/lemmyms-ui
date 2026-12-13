import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _PaperComponent as Paper,
  _SegmentedButtonsComponent as SegmentedButtons,
  _SegmentedButtonComponent as SegmentedButton,
  _PopupComponent as Popup,
  _CheckboxComponent as Checkbox,
  _InputComponent as Input,
  _SelectComponent as Select,
  _OptionComponent as Option,
  _IconComponent as Icon,
} from "@varlet/ui";

import FeedToolbar from "./FeedToolbar.vue";
import { createLocalization } from "../../services/localization";

const listingOptions = [
  { label: "Local", value: "local" },
  { label: "All", value: "all" },
  { label: "Subscribed", value: "subscribed" },
];
const contentOptions = [
  { label: "Posts", value: "post" },
  { label: "Comments", value: "comment" },
];
const sortOptions = [
  { label: "New", value: "new" },
  { label: "Top", value: "top" },
];
const viewOptions = [
  { label: "List", value: "list" },
  { label: "Card", value: "card" },
];

async function mountToolbar(overrides: Record<string, unknown> = {}) {
  const host = document.createElement("div");
  document.body.append(host);
  const listeners = {
    "onUpdate:listingType": vi.fn(),
    "onUpdate:contentType": vi.fn(),
    "onUpdate:sort": vi.fn(),
    "onUpdate:view": vi.fn(),
    "onUpdate:time": vi.fn(),
    "onUpdate:showHidden": vi.fn(),
    "onUpdate:showRead": vi.fn(),
    "onUpdate:hideMedia": vi.fn(),
  };
  const app = createApp(FeedToolbar, {
    listingType: "local",
    contentType: "post",
    sort: "new",
    view: "list",
    time: "0seconds",
    showHidden: false,
    showRead: true,
    hideMedia: false,
    listingOptions,
    contentOptions,
    sortOptions,
    viewOptions,
    ...listeners,
    ...overrides,
  });
  app.component("var-button", Button);
  app.component("var-paper", Paper);
  app.component("var-segmented-buttons", SegmentedButtons);
  app.component("var-segmented-button", SegmentedButton);
  app.component("var-popup", Popup);
  app.component("var-checkbox", Checkbox);
  app.component("var-input", Input);
  app.component("var-select", Select);
  app.component("var-option", Option);
  app.component("var-icon", Icon);
  app.provide("i18n", await createLocalization("en"));
  app.mount(host);
  await nextTick();
  return { app, host, listeners };
}

describe("feed toolbar", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("restores the selected scope and emits a scope change", async () => {
    const { app, host, listeners } = await mountToolbar({
      listingType: "subscribed",
      sort: "top",
      view: "card",
    });

    expect(host.textContent).toContain("Top");
    expect(host.textContent).toContain("Card");

    const all = Array.from(
      host.querySelectorAll<HTMLButtonElement>('button[role="radio"]'),
    ).find(button => button.textContent?.trim() === "All");
    all?.click();
    await nextTick();

    expect(listeners["onUpdate:listingType"]).toHaveBeenCalledWith("all");
    app.unmount();
  });

  it("uses the default elevated paper surface", async () => {
    const { app, host } = await mountToolbar();

    const paper = host.querySelector(".feed-toolbar");
    expect(paper?.classList.contains("var-paper--outlined")).toBe(false);
    expect(paper?.classList.contains("var-elevation--1")).toBe(true);
    app.unmount();
  });

  it("opens the advanced filters and emits visibility changes", async () => {
    const { app, host, listeners } = await mountToolbar();

    const filterButton = host.querySelector<HTMLButtonElement>(
      ".feed-toolbar__filter",
    );
    filterButton?.click();
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("Show hidden"),
    );

    expect(document.body.textContent).toContain("Hide posts with media");

    const checkbox = document.body.querySelector<HTMLElement>(".var-checkbox");
    checkbox?.click();
    await nextTick();

    expect(listeners["onUpdate:showHidden"]).toHaveBeenCalledWith(true);
    app.unmount();
  });
});
