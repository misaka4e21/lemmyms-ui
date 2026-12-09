import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
} from "@varlet/ui";

import LocalizedButton from "./LocalizedButton.vue";
import LocalizedTextField from "./LocalizedTextField.vue";
import LocalizedSelect from "./LocalizedSelect.vue";
import {
  changeLocalizationLanguage,
  createLocalization,
} from "../services/localization";
import { applyTheme } from "../services/theme";

describe("MD2 themes and localized controls", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-lemmy-theme");
    document.querySelector("#varlet-style-vars")?.remove();
    document.querySelector("#lemmy-custom-theme")?.remove();
    vi.restoreAllMocks();
  });

  it("displays the selected option before its menu is opened", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(LocalizedSelect, {
      label: "Sort",
      modelValue: "hot",
      options: [
        { value: "hot", label: "Hot" },
        { value: "new", label: "New" },
      ],
    });
    app.mount(host);
    expect(host.querySelector(".form-field__label")?.textContent).toContain(
      "Sort",
    );
    expect(host.querySelector(".var-field-decorator__placeholder")).toBeNull();
    expect(host.textContent).toContain("Hot");
    app.unmount();
  });

  it("keeps text field labels outside the control and exposes hints and errors", async () => {
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(LocalizedTextField, {
      labelKey: "more",
      hintKey: "more",
      error: "Required",
    });
    app.component("var-input", Input);
    app.provide("i18n", localization);
    app.mount(host);

    expect(host.querySelector(".form-field__label")?.textContent).toContain(
      "More",
    );
    expect(host.querySelector(".var-field-decorator__placeholder")).toBeNull();
    expect(host.querySelectorAll("small")).toHaveLength(2);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      "Required",
    );
    expect(
      host.querySelector(".var-input")?.getAttribute("aria-describedby"),
    ).toMatch(/hint-/);
    app.unmount();
  });

  it("switches between light and dark MD2 tokens", () => {
    applyTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.querySelector("#varlet-style-vars")?.textContent).toContain(
      "--hsl-primary:359, 43%, 44%",
    );

    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.querySelector("#varlet-style-vars")?.textContent).toContain(
      "--hsl-body:0, 10%, 11%",
    );
  });

  it("keeps legacy named themes as MD2 palette choices", () => {
    applyTheme("darkly-red");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.dataset.lemmyTheme).toBe("darkly-red");
    expect(document.querySelector("#varlet-style-vars")?.textContent).toContain(
      "--hsl-primary:354, 70%, 68%",
    );

    applyTheme("litely-red");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.querySelector("#varlet-style-vars")?.textContent).toContain(
      "--hsl-primary:354, 70%, 45%",
    );

    applyTheme("darkly-pureblack");
    expect(document.querySelector("#varlet-style-vars")?.textContent).toContain(
      "--hsl-body:0, 0%, 0%",
    );
  });

  it("loads a configured custom theme stylesheet and clears it on reset", () => {
    applyTheme("community-custom");
    expect(
      (document.querySelector("#lemmy-custom-theme") as HTMLLinkElement)?.href,
    ).toContain("/static/vue/assets/css/themes/community-custom.css");
    applyTheme("light");
    expect(document.querySelector("#lemmy-custom-theme")).toBeNull();
  });

  it("renders translated Varlet controls with native labels and keyboard focus", async () => {
    const localization = await createLocalization("zh-TW");
    const host = document.createElement("div");
    document.body.append(host);
    const clicked = vi.fn();
    const app = createApp({
      render: () =>
        h("div", [
          h(LocalizedButton, { labelKey: "more", onClick: clicked }),
          h(LocalizedTextField, { labelKey: "more" }),
        ]),
    });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.provide("i18n", localization);
    app.mount(host);

    const button = host.querySelector("button");
    expect(button?.textContent).toContain("更多");
    expect(button?.type).toBe("button");
    expect(button?.tabIndex).toBe(0);
    button?.focus();
    expect(document.activeElement).toBe(button);
    button?.click();
    expect(clicked).toHaveBeenCalledOnce();

    const input = host.querySelector("input");
    const label = host.querySelector("label");
    expect(label?.textContent).toContain("更多");
    expect(input?.getAttribute("aria-label")).toBe("更多");
    await changeLocalizationLanguage(localization, "en");
    await nextTick();
    expect(button?.textContent).toContain("More");
    app.unmount();
  });
});
