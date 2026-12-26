import { createApp } from "vue";
import { Dialog } from "@varlet/ui";
import "@varlet/ui/es/dialog/style/index.mjs";
import "@varlet/ui/es/loading/style/index.mjs";
import "@varlet/ui/es/loading-bar/style/index.mjs";
import "./styles/tokens.css";
import "./styles/global.css";

import App from "./App.vue";
import { router } from "./router";
import {
  applyStartupLanguage,
  createBootstrapLocalization,
} from "./services/localization";
import { getPreference } from "./services/preferences";
import { applyTheme } from "./services/theme";

const browserLanguage =
  typeof navigator === "undefined" ? "en" : (navigator.languages[0] ?? "en");
const localization = await createBootstrapLocalization();
applyTheme(getPreference("theme", "system") as "light" | "dark" | "system");

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker
    .register("/service-worker.js")
    .catch(() => undefined);
}

const app = createApp(App);
app.use(Dialog);
app.provide("i18n", localization);
app.use(router);
app.mount("#app");
void applyStartupLanguage(localization, browserLanguage);
