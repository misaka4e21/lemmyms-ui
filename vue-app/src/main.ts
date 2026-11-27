import { createApp } from "vue";
import { Dialog } from "@varlet/ui";
import "@varlet/ui/es/dialog/style/index.mjs";

import App from "./App.vue";
import { router } from "./router";
import { createLocalization } from "./services/localization";
import { getPreference } from "./services/preferences";
import { applyTheme } from "./services/theme";

const preferredLanguage = getPreference("interfaceLanguage", "browser");
const browserLanguage =
  typeof navigator === "undefined" ? "en" : (navigator.languages[0] ?? "en");
const localization = await createLocalization(
  preferredLanguage === "browser" ? browserLanguage : preferredLanguage,
);
applyTheme(getPreference("theme", "system") as "light" | "dark" | "system");

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker
    .register("/service-worker.js")
    .catch(() => undefined);
}

const app = createApp(App);
app.use(Dialog);
app.provide("i18n", localization).use(router).mount("#app");
