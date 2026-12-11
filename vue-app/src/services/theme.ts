import { StyleProvider, Themes } from "@varlet/ui";
import { computed, ref } from "vue";

import { getPreference, setPreference } from "./preferences";

export type ThemeMode = "light" | "dark" | "system";
export type ThemeSelection = ThemeMode | string;

export const themeMode = ref<ThemeSelection>(
  getPreference("theme", "system") ?? "system",
);
const systemDark = ref(
  typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches,
);
export const resolvedTheme = computed(() => paletteMode(themeMode.value));

const themes = {
  light: {
    "--color-scheme": "light",
    "--hsl-body": "300, 100%, 99%",
    "--hsl-text": "0, 10%, 11%",
    "--hsl-primary": "359, 43%, 44%",
    "--hsl-on-primary": "0, 0%, 100%",
    "--hsl-primary-container": "3, 100%, 92%",
    "--hsl-on-primary-container": "354, 100%, 13%",
    "--hsl-info": "2, 17%, 40%",
    "--hsl-on-info": "0, 0%, 100%",
    "--hsl-info-container": "3, 100%, 92%",
    "--hsl-on-info-container": "0, 35%, 13%",
    "--hsl-warning": "37, 42%, 32%",
    "--hsl-on-warning": "0, 0%, 100%",
    "--hsl-warning-container": "36, 100%, 84%",
    "--hsl-on-warning-container": "38, 100%, 8%",
    "--hsl-danger": "0, 75%, 42%",
    "--hsl-on-danger": "0, 0%, 100%",
    "--hsl-danger-container": "6, 100%, 92%",
    "--hsl-on-danger-container": "358, 100%, 13%",
    "--hsl-on-surface-variant": "4, 11%, 29%",
    "--hsl-inverse-surface": "8, 8%, 20%",
    "--hsl-success": "122, 39%, 39%",
    "--hsl-surface-container": "0, 0%, 100%",
    "--hsl-surface-container-low": "0, 0%, 96%",
    "--hsl-surface-container-high": "0, 0%, 94%",
    "--hsl-outline": "3, 8%, 48%",
    "--color-outline": "hsla(var(--hsl-outline), 1)",
    "--color-outline-variant": "hsla(var(--hsl-outline), 0.12)",
    "--surface-page": "var(--color-body)",
    "--surface-card": "var(--color-surface-container-highest)",
    "--surface-panel": "var(--color-surface-container)",
    "--surface-subtle": "var(--color-surface-container-low)",
    "--surface-hover": "hsla(var(--hsl-primary), 0.08)",
    "--surface-selected": "hsla(var(--hsl-primary), 0.12)",
    "--text-primary": "var(--color-text)",
    "--text-secondary": "var(--color-on-surface-variant)",
    "--divider": "var(--color-outline-variant)",
    "--status-danger-surface": "var(--color-danger-container)",
    "--status-on-danger-surface": "var(--color-on-danger-container)",
    "--button-border-radius": "4px",
    "--card-border-radius": "4px",
  },
  dark: {
    "--color-scheme": "dark",
    "--hsl-body": "0, 10%, 11%",
    "--hsl-text": "4, 28%, 90%",
    "--hsl-primary": "2, 100%, 85%",
    "--hsl-on-primary": "354, 72%, 22%",
    "--hsl-primary-container": "357, 52%, 33%",
    "--hsl-on-primary-container": "3, 100%, 92%",
    "--hsl-info": "3, 46%, 82%",
    "--hsl-on-info": "0, 25%, 21%",
    "--hsl-info-container": "2, 20%, 30%",
    "--hsl-on-info-container": "3, 100%, 92%",
    "--hsl-warning": "36, 62%, 72%",
    "--hsl-on-warning": "40, 86%, 14%",
    "--hsl-warning-container": "39, 57%, 23%",
    "--hsl-on-warning-container": "36, 100%, 84%",
    "--hsl-danger": "6, 100%, 84%",
    "--hsl-on-danger": "357, 100%, 21%",
    "--hsl-danger-container": "356, 100%, 29%",
    "--hsl-on-danger-container": "6, 100%, 84%",
    "--hsl-on-surface-variant": "3, 22%, 80%",
    "--hsl-inverse-surface": "4, 28%, 90%",
    "--hsl-success": "122, 39%, 65%",
    "--hsl-surface-container": "0, 0%, 16%",
    "--hsl-surface-container-low": "0, 0%, 14%",
    "--hsl-surface-container-high": "0, 0%, 20%",
    "--hsl-outline": "3, 10%, 59%",
    "--color-outline": "hsla(var(--hsl-outline), 1)",
    "--color-outline-variant": "hsla(var(--hsl-outline), 0.12)",
    "--surface-page": "var(--color-body)",
    "--surface-card": "var(--color-surface-container-highest)",
    "--surface-panel": "var(--color-surface-container)",
    "--surface-subtle": "var(--color-surface-container-low)",
    "--surface-hover": "hsla(var(--hsl-primary), 0.08)",
    "--surface-selected": "hsla(var(--hsl-primary), 0.12)",
    "--text-primary": "var(--color-text)",
    "--text-secondary": "var(--color-on-surface-variant)",
    "--divider": "var(--color-outline-variant)",
    "--status-danger-surface": "var(--color-danger-container)",
    "--status-on-danger-surface": "var(--color-on-danger-container)",
    "--button-border-radius": "4px",
    "--card-border-radius": "4px",
  },
} as const;

const namedThemePalettes: Record<
  string,
  { mode: "light" | "dark"; primary: string; body?: string }
> = {
  darkly: { mode: "dark", primary: "262, 84%, 72%" },
  "darkly-red": { mode: "dark", primary: "354, 70%, 68%" },
  "darkly-compact": { mode: "dark", primary: "262, 84%, 72%" },
  "darkly-pureblack": {
    mode: "dark",
    primary: "262, 84%, 72%",
    body: "0, 0%, 0%",
  },
  litely: { mode: "light", primary: "262, 100%, 47%" },
  "litely-red": { mode: "light", primary: "354, 70%, 45%" },
  "litely-compact": { mode: "light", primary: "262, 100%, 47%" },
  "vaporwave-dark": { mode: "dark", primary: "181, 100%, 55%" },
  "vaporwave-light": { mode: "light", primary: "318, 75%, 48%" },
  "i386-dark": { mode: "dark", primary: "208, 74%, 60%" },
  "RBlind-Dark": { mode: "dark", primary: "48, 100%, 62%" },
  "RBlind-Light": { mode: "light", primary: "223, 100%, 36%" },
};
export const legacyThemeNames = Object.keys(namedThemePalettes);

function paletteMode(mode: ThemeSelection): "light" | "dark" {
  if (mode in namedThemePalettes) return namedThemePalettes[mode].mode;
  if (mode === "system") return systemDark.value ? "dark" : "light";
  return mode === "dark" ? "dark" : "light";
}

function primaryFor(mode: ThemeSelection): string {
  return (
    namedThemePalettes[mode]?.primary ??
    themes[paletteMode(mode)]["--hsl-primary"]
  );
}

function updateThemeColor(mode: ThemeSelection) {
  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = `hsl(${primaryFor(mode)})`;
}

export function applyTheme(mode: ThemeSelection) {
  themeMode.value = mode;
  setPreference("theme", mode);
  const resolved = paletteMode(mode);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.lemmyTheme = mode;
  document.documentElement.style.colorScheme = resolved;
  const named = namedThemePalettes[mode];
  let customStylesheet = document.getElementById(
    "lemmy-custom-theme",
  ) as HTMLLinkElement | null;
  if (!named && mode !== "light" && mode !== "dark" && mode !== "system") {
    if (!customStylesheet) {
      customStylesheet = document.createElement("link");
      customStylesheet.id = "lemmy-custom-theme";
      customStylesheet.rel = "stylesheet";
      document.head.append(customStylesheet);
    }
    customStylesheet.href = `/static/vue/assets/css/themes/${encodeURIComponent(mode)}.css`;
  } else {
    customStylesheet?.remove();
  }
  StyleProvider({
    ...(resolved === "dark" ? Themes.dark : {}),
    ...themes[resolved],
    ...(named
      ? {
          "--hsl-primary": named.primary,
          ...(named.body ? { "--hsl-body": named.body } : {}),
        }
      : {}),
  });
  updateThemeColor(mode);
}

if (typeof window !== "undefined" && window.matchMedia) {
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", event => {
      systemDark.value = event.matches;
      if (themeMode.value === "system") applyTheme("system");
    });
}

export function toggleTheme() {
  applyTheme(resolvedTheme.value === "dark" ? "light" : "dark");
}

export const md2ThemeTokens = themes;
