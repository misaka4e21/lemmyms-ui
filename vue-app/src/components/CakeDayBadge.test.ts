import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "vue";
import CakeDayBadge from "./CakeDayBadge.vue";
import { createLocalization } from "../services/localization";

describe("cake day badge", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  async function mount(publishedAt: string) {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CakeDayBadge, { publishedAt, name: "alice" });
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    return { app, host };
  }

  it("shows a badge on the account anniversary", async () => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const { app, host } = await mount(`2000-${month}-${day}T00:00:00Z`);
    expect(host.querySelector(".cake-day-badge")).not.toBeNull();
    app.unmount();
  });

  it("does not show a badge without a publish date", async () => {
    const { app, host } = await mount("");
    expect(host.querySelector(".cake-day-badge")).toBeNull();
    app.unmount();
  });
});
