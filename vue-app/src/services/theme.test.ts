import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { applyTheme, legacyThemeNames, md2ThemeTokens } from "./theme";

const requiredTokens = [
  "--color-outline-variant",
  "--surface-page",
  "--surface-card",
  "--surface-panel",
  "--surface-subtle",
  "--surface-hover",
  "--surface-selected",
  "--text-primary",
  "--text-secondary",
  "--divider",
  "--status-danger-surface",
  "--status-on-danger-surface",
];

const legacyFontName = ["Ro", "boto"].join("");

const sourceRoot = join(process.cwd(), "vue-app/src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : [path];
  });
}

describe("MD2 theme and font tokens", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.removeAttribute("data-lemmy-theme");
    document.querySelector("#varlet-style-vars")?.remove();
    document.querySelector("#lemmy-custom-theme")?.remove();
    document.querySelector('meta[name="theme-color"]')?.remove();
  });

  it("keeps the required palette aliases in both color schemes", () => {
    for (const mode of ["light", "dark"] as const) {
      const tokens = md2ThemeTokens[mode] as Record<string, string>;
      for (const token of requiredTokens) {
        expect(tokens[token], `${mode} ${token}`).toBeTruthy();
      }
    }
  });

  it("updates the browser theme color from the active palette", () => {
    applyTheme("light");
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.content,
    ).toBe("hsl(359, 43%, 44%)");

    applyTheme("dark");
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.content,
    ).toBe("hsl(2, 100%, 85%)");

    applyTheme("darkly-red");
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.content,
    ).toBe("hsl(354, 70%, 68%)");
  });

  it("maps status surfaces to danger containers in both schemes", () => {
    for (const mode of ["light", "dark"] as const) {
      const tokens = md2ThemeTokens[mode] as Record<string, string>;
      expect(tokens["--status-danger-surface"]).toBe(
        "var(--color-danger-container)",
      );
      expect(tokens["--status-on-danger-surface"]).toBe(
        "var(--color-on-danger-container)",
      );
    }
    expect(md2ThemeTokens.light["--hsl-danger-container"]).not.toBe(
      md2ThemeTokens.dark["--hsl-danger-container"],
    );
  });

  it("starts with the light primary theme color", () => {
    const html = readFileSync(
      join(process.cwd(), "vue-app/index.html"),
      "utf8",
    );
    expect(html).toContain('content="#a04042"');
    expect(html).not.toContain("#6750a4");
  });

  it("selectable named themes each match a served css file", () => {
    // The Vue selector offers exactly these plus light/dark/system, so each named
    // theme needs a matching css file the build actually serves.
    const themeRoot = join(process.cwd(), "public-vue/assets/css/themes");
    const served = readdirSync(themeRoot)
      .filter(file => file.endsWith(".css"))
      .map(file => file.slice(0, -4));
    expect(legacyThemeNames).toHaveLength(12);
    for (const name of legacyThemeNames) {
      expect(served, name).toContain(name);
    }
    for (const name of served) {
      expect(legacyThemeNames, name).toContain(name);
    }
  });

  it("named themes each resolve every required semantic alias", () => {
    // Named palettes override only primary/body, so every alias must still come
    // through the resolved scheme rather than a light-only fallback.
    for (const name of legacyThemeNames) {
      applyTheme(name);
      const style = document.querySelector("#varlet-style-vars");
      const css = (style?.textContent || style?.innerHTML || "") as string;
      for (const token of requiredTokens) {
        expect(css, `${name} ${token}`).toContain(`${token}:`);
      }
    }
  });

  it("owns semantic aliases in theme.ts, not duplicated in tokens.css", () => {
    const tokens = readFileSync(
      join(process.cwd(), "vue-app/src/styles/tokens.css"),
      "utf8",
    );
    for (const token of requiredTokens) {
      expect(tokens, token).not.toMatch(new RegExp(`\\b${token}:`));
    }
  });

  it("keeps first-paint fallbacks in the global style layer", () => {
    // Body must paint before applyTheme runs, so the shell background/text keep
    // a resolved fallback in global.css.
    const global = readFileSync(
      join(process.cwd(), "vue-app/src/styles/global.css"),
      "utf8",
    );
    expect(global).toMatch(
      /body\s*{[\s\S]*background:\s*var\(--surface-page,\s*#/,
    );
    expect(global).toMatch(/body\s*{[\s\S]*color:\s*var\(--text-primary,\s*#/);
  });

  it("applies the device font stack to the body and app root", () => {
    const tokens = readFileSync(
      join(process.cwd(), "vue-app/src/styles/tokens.css"),
      "utf8",
    );
    const global = readFileSync(
      join(process.cwd(), "vue-app/src/styles/global.css"),
      "utf8",
    );
    expect(tokens).toMatch(/--ui-font-family:\s*system-ui/);
    expect(tokens).not.toContain(legacyFontName);
    expect(global).toContain("html body");
    expect(global).toContain("#app {");
  });

  it("does not use removed color names or a bundled legacy font", () => {
    const forbiddenColor =
      /var\(\s*--color-(?:surface|on-surface|error-container|on-error-container)(?![\w-])/;
    const files = sourceFiles(sourceRoot).filter(
      path => !path.endsWith(".test.ts"),
    );

    for (const path of files) {
      const source = readFileSync(path, "utf8");
      if (path.endsWith(".vue")) {
        expect(source, path).not.toMatch(forbiddenColor);
      }
      if (/\.(vue|ts|css)$/.test(path)) {
        expect(source, path).not.toContain(legacyFontName);
      }
    }
  });
});
