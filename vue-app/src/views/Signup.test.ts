import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import Signup from "./Signup.vue";
import { createLocalization } from "../services/localization";
import { currentRouteState } from "../router";
import { lemmyApi } from "../services/api";

describe("registration captcha", () => {
  afterEach(() => {
    currentRouteState.value = undefined;
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  it("shows an application editor even when no question is configured", async () => {
    const data = {
      site: {
        site_view: {
          site: {},
          local_site: { registration_mode: "require_application" },
        },
        oauth_providers: [],
      },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/signup", component: Signup, meta: { routeData: { data } } },
      ],
    });
    await router.push("/signup");
    await router.isReady();
    const app = createApp(Signup);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(host.querySelector(".markdown-editor textarea")).not.toBeNull();
    app.unmount();
    router.options.history.destroy();
  });
  it("plays captcha audio, permits replay, and resets it after refresh", async () => {
    const audio = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      onended: null as null | (() => void),
      currentTime: 0,
    };
    const AudioMock = vi.fn(function () {
      return audio;
    });
    vi.stubGlobal("Audio", AudioMock);
    vi.spyOn(lemmyApi, "getCaptcha").mockResolvedValue({
      state: "success",
      data: { ok: { png: "bmV3", wav: "bmV3", uuid: "new" } },
    } as never);
    const data = {
      site: {
        site_view: {
          site: {},
          local_site: {
            registration_mode: "open",
            legal_information: "Please read **the terms**.",
          },
        },
        oauth_providers: [],
      },
      captcha: { ok: { png: "aW1n", wav: "d2F2", uuid: "old" } },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/signup", component: Signup, meta: { routeData: { data } } },
        { path: "/login", component: { template: "<div />" } },
      ],
    });
    await router.push("/signup");
    await router.isReady();
    const app = createApp(Signup);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const legalHeader = host.querySelector<HTMLElement>(
      ".var-collapse-item__header",
    )!;
    const legalContent = host.querySelector<HTMLElement>(
      ".var-collapse-item__content",
    )!;
    expect(legalContent.style.display).toBe("none");
    legalHeader.click();
    await vi.waitFor(() => expect(legalContent.style.display).not.toBe("none"));
    expect(legalContent.querySelector("strong")?.textContent).toBe("the terms");
    const play = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Play captcha audio"]',
    )!;
    expect(play).not.toBeNull();
    play.click();
    await vi.waitFor(() => expect(audio.play).toHaveBeenCalledOnce());
    expect(AudioMock).toHaveBeenCalledWith("data:audio/wav;base64,d2F2");
    await vi.waitFor(() => expect(play.disabled).toBe(true));
    audio.onended?.();
    await vi.waitFor(() => expect(play.disabled).toBe(false));
    play.click();
    await vi.waitFor(() => expect(audio.play).toHaveBeenCalledTimes(2));
    const refresh = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.trim().toLowerCase() === "refresh",
    );
    refresh?.click();
    await vi.waitFor(() => expect(audio.pause).toHaveBeenCalled());
    await vi.waitFor(() => expect(play.disabled).toBe(false));
    app.unmount();
    router.options.history.destroy();
  });

  it("requires legal consent and offers the NSFW preference without a site warning", async () => {
    const register = vi.spyOn(lemmyApi, "register").mockResolvedValue({
      state: "failed",
      err: new Error("Registration failed"),
    } as never);
    const data = {
      site: {
        site_view: {
          site: {},
          local_site: { registration_mode: "open", legal_information: "Terms" },
        },
        oauth_providers: [],
      },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/signup", component: Signup, meta: { routeData: { data } } },
        { path: "/login", component: { template: "<div />" } },
      ],
    });
    await router.push("/signup");
    await router.isReady();
    const app = createApp(Signup);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const fields = ["Username", "Password", "Verify password"];
    for (const [label, value] of fields.map((label, index) => [
      label,
      index === 0 ? "alice" : "password123",
    ])) {
      const input = host.querySelector<HTMLInputElement>(
        `input[aria-label="${label}"]${label === "Username" ? "" : '[type="password"]'}`,
      )!;
      expect(input).not.toBeNull();
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await nextTick();
    }
    expect(host.textContent).toContain(
      (await createLocalization("en")).t("show_nsfw"),
    );
    const form = host.querySelector("form")!;
    const submit = form.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
    await vi.waitFor(() => expect(submit.disabled).toBe(true));
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    expect(register).not.toHaveBeenCalled();
    (host.querySelector("label.check [role=checkbox]") as HTMLElement).click();
    await vi.waitFor(() =>
      expect(
        host
          .querySelector("label.check [role=checkbox]")
          ?.getAttribute("aria-checked"),
      ).toBe("true"),
    );
    await vi.waitFor(() => expect(submit.disabled).toBe(false));
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ username: "alice", show_nsfw: false }),
      ),
    );
    app.unmount();
    router.options.history.destroy();
  });
});
