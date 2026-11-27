import { afterEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _InputComponent as Input,
  _TabsComponent as Tabs,
  _TabComponent as Tab,
} from "@varlet/ui";

import MarkdownEditor from "./MarkdownEditor.vue";
import { createLocalization } from "../services/localization";

describe("Markdown editor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("switches between editing and a rendered Markdown preview", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(MarkdownEditor, {
      modelValue: "**Formatted**",
      label: "Post body",
      "onUpdate:modelValue": () => undefined,
    });
    app.component("var-input", Input);
    app.component("var-button", Button);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    expect(host.querySelector("textarea")).not.toBeNull();
    Array.from(host.querySelectorAll<HTMLElement>(".var-tab"))
      .find(tab => tab.textContent?.includes("Preview"))
      ?.click();
    await nextTick();
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.querySelector(".markdown-preview strong")?.textContent).toBe(
      "Formatted",
    );
    app.unmount();
  });
});
