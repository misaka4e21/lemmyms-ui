import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";
import {
  _ButtonComponent as Button,
  _IconComponent as Icon,
  _PaperComponent as Paper,
} from "@varlet/ui";

import FilterPanel from "./FilterPanel.vue";
import DirectoryToolbar from "./DirectoryToolbar.vue";
import PageHeader from "./PageHeader.vue";
import SocialLayout from "./SocialLayout.vue";
import ContextRail from "./ContextRail.vue";
import DirectoryPage from "./DirectoryPage.vue";
import TopbarIconButton from "./TopbarIconButton.vue";

describe("shared layout components", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders one page title with the shared display role", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(
          PageHeader,
          { eyebrow: "Example", title: "Home" },
          { actions: () => h("button", "Action") },
        ),
    });
    app.mount(host);

    const titles = host.querySelectorAll("h1#page-title");
    expect(titles).toHaveLength(1);
    expect(titles[0].textContent).toContain("Home");
    expect(titles[0].classList.contains("type-display")).toBe(true);
    expect(host.querySelector(".page-header__eyebrow")?.textContent).toContain(
      "Example",
    );
    expect(host.querySelector(".page-header__actions")?.textContent).toContain(
      "Action",
    );
    app.unmount();
  });

  it("uses an elevated Varlet paper surface for filter content", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(FilterPanel, null, { default: () => h("span", "Filters") }),
    });
    app.component("var-paper", Paper);
    app.mount(host);

    const paper = host.querySelector(".filter-panel");
    expect(paper?.classList.contains("var-paper--outlined")).toBe(false);
    expect(paper?.classList.contains("var-elevation--1")).toBe(true);
    expect(paper?.textContent).toContain("Filters");
    expect(paper?.querySelector(".filter-panel__content")).not.toBeNull();
    app.unmount();
  });

  it("uses the default elevated paper surface for directory toolbars", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(DirectoryToolbar, null, { default: () => h("span", "Filters") }),
    });
    app.component("var-paper", Paper);
    app.mount(host);

    const paper = host.querySelector(".directory-toolbar");
    expect(paper?.classList.contains("var-paper--outlined")).toBe(false);
    expect(paper?.classList.contains("var-elevation--1")).toBe(true);
    app.unmount();
  });

  it("renders a 48px round app-bar button and forwards clicks", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const clicked = vi.fn();
    const app = createApp({
      render: () =>
        h(
          TopbarIconButton,
          { label: "Menu", onClick: clicked },
          { default: () => h(Icon, { name: "menu" }) },
        ),
    });
    app.component("var-button", Button);
    app.mount(host);

    const button = host.querySelector<HTMLButtonElement>("button");
    expect(button?.classList.contains("topbar-icon-button")).toBe(true);
    expect(button?.classList.contains("var-button--round")).toBe(true);
    expect(button?.getAttribute("aria-label")).toBe("Menu");
    button?.click();
    expect(clicked).toHaveBeenCalledOnce();
    app.unmount();
  });

  it("centers the feed column and omits an empty rail", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(SocialLayout, { width: "feed" }, { default: () => h("p", "Feed") }),
    });
    app.mount(host);

    expect(host.querySelector(".social-layout--feed")).not.toBeNull();
    expect(host.querySelector(".social-layout__rail")).toBeNull();
    expect(host.querySelector(".social-layout__main")?.textContent).toContain(
      "Feed",
    );
    app.unmount();
  });

  it("renders the discussion width and an optional rail", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(
          SocialLayout,
          { width: "discussion" },
          {
            default: () => h("p", "Discussion"),
            rail: () =>
              h(ContextRail, { label: "About" }, () => h("p", "Rail")),
          },
        ),
    });
    app.mount(host);

    expect(host.querySelector(".social-layout--discussion")).not.toBeNull();
    expect(host.querySelector(".social-layout--with-rail")).not.toBeNull();
    expect(host.querySelector(".social-layout__rail")?.textContent).toContain(
      "Rail",
    );
    expect(host.querySelector(".context-rail__summary")?.textContent).toContain(
      "About",
    );
    app.unmount();
  });

  it("renders the directory layout with a toolbar and rail", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp({
      render: () =>
        h(
          DirectoryPage,
          { railLabel: "Directory" },
          {
            header: () => h("h1", { id: "page-title" }, "Directory"),
            toolbar: () => h("span", "Toolbar"),
            default: () => h("p", "Results"),
            rail: () => h("p", "Rail"),
          },
        ),
    });
    app.component("var-paper", Paper);
    app.mount(host);

    expect(host.querySelector(".social-layout--directory")).not.toBeNull();
    expect(host.querySelector(".directory-toolbar")).not.toBeNull();
    expect(host.querySelector(".context-rail__summary")?.textContent).toContain(
      "Directory",
    );
    expect(host.querySelector(".social-layout__main")?.textContent).toContain(
      "Results",
    );
    app.unmount();
  });
});
