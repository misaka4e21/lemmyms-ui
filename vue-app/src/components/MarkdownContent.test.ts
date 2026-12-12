import { afterEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";

import MarkdownContent from "./MarkdownContent.vue";
import { createLocalization } from "../services/localization";

async function mount(source: string) {
  const host = document.createElement("div");
  document.body.append(host);

  // ESLint does not resolve types from Vue SFC imports.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  const app = createApp(MarkdownContent, { source });
  app.provide("i18n", await createLocalization("en"));
  app.mount(host);

  return { host, app };
}

describe("Markdown content spoilers", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("reveals and hides an inline spoiler with a pointer", async () => {
    const { host, app } = await mount(
      "before [spoiler]hidden text[/spoiler] after",
    );
    const spoiler = host.querySelector<HTMLElement>(".spoiler-blurred")!;

    expect(spoiler.tagName).toBe("SPAN");
    expect(spoiler.getAttribute("role")).toBe("button");
    expect(spoiler.getAttribute("tabindex")).toBe("0");
    expect(spoiler.getAttribute("aria-expanded")).toBe("false");
    expect(spoiler.getAttribute("aria-label")).toBe("spoiler");
    expect(
      spoiler.querySelector(".spoiler-content")?.hasAttribute("inert"),
    ).toBe(true);

    spoiler.click();
    await nextTick();

    expect(spoiler.classList.contains("spoiled")).toBe(true);
    expect(spoiler.getAttribute("aria-expanded")).toBe("true");
    expect(spoiler.getAttribute("role")).toBeNull();
    expect(
      spoiler.querySelector(".spoiler-content")?.hasAttribute("inert"),
    ).toBe(false);

    spoiler.click();
    await nextTick();

    expect(spoiler.classList.contains("spoiler-blurred")).toBe(true);
    app.unmount();
  });

  it("reveals an inline spoiler with Enter and Space", async () => {
    const { host, app } = await mount(
      "before [spoiler]keyboard[/spoiler] after",
    );
    const spoiler = host.querySelector<HTMLElement>(".spoiler-blurred")!;

    spoiler.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    await nextTick();
    expect(spoiler.classList.contains("spoiled")).toBe(true);

    spoiler.click();
    await nextTick();
    expect(spoiler.classList.contains("spoiler-blurred")).toBe(true);

    spoiler.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true }),
    );
    await nextTick();
    expect(spoiler.classList.contains("spoiled")).toBe(true);
    app.unmount();
  });

  it("renders a block spoiler as a div", async () => {
    const { host, app } = await mount("[spoiler]\nblock text\n[/spoiler]");
    const spoiler = host.querySelector<HTMLElement>(".spoiler-blurred")!;

    expect(spoiler.tagName).toBe("DIV");
    expect(spoiler.textContent).toContain("block text");
    app.unmount();
  });

  it("keeps a revealed spoiler open when an interactive child is clicked", async () => {
    const { host, app } = await mount(
      "[spoiler][url=https://example.org]link[/url][/spoiler]",
    );
    const spoiler = host.querySelector<HTMLElement>(".spoiler-blurred")!;

    spoiler.click();
    await nextTick();

    const link = spoiler.querySelector<HTMLAnchorElement>("a")!;
    link.addEventListener("click", event => event.preventDefault(), {
      once: true,
    });
    link.click();
    await nextTick();

    expect(spoiler.classList.contains("spoiled")).toBe(true);
    app.unmount();
  });

  it("does not nest a button inside a link", async () => {
    const { host, app } = await mount(
      "[url=https://example.org][spoiler]inside[/spoiler][/url]",
    );
    const spoiler = host.querySelector<HTMLElement>(".spoiler-blurred")!;

    expect(spoiler.closest("a")).not.toBeNull();
    expect(spoiler.getAttribute("role")).toBeNull();
    expect(spoiler.getAttribute("tabindex")).toBeNull();
    expect(
      spoiler.querySelector(".spoiler-content")?.hasAttribute("inert"),
    ).toBe(false);

    spoiler.click();
    await nextTick();

    expect(spoiler.classList.contains("spoiled")).toBe(true);
    app.unmount();
  });
});
