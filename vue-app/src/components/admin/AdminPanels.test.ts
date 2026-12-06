import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, reactive } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _ImageComponent as Image,
  _ImagePreviewComponent as ImagePreview,
  _InputComponent as Input,
  _UploaderComponent as Uploader,
} from "@varlet/ui";

import AdminAuthenticationPanel from "./AdminAuthenticationPanel.vue";
import AdminEmojisPanel from "./AdminEmojisPanel.vue";
import AdminInstancesPanel from "./AdminInstancesPanel.vue";
import AdminRateLimitsPanel from "./AdminRateLimitsPanel.vue";
import { createLocalization } from "../../services/localization";

async function mount(
  component: unknown,
  settings: Record<string, unknown>,
  api: Record<string, unknown>,
) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(component as never, {
    settings: reactive(settings),
    api,
  });
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-checkbox", Checkbox);
  app.component("var-image", Image);
  app.component("var-image-preview", ImagePreview);
  app.component("var-input", Input);
  app.component("var-uploader", Uploader);
  app.provide("i18n", await createLocalization("en"));
  app.mount(host);
  return { app, host };
}

describe("admin settings panels", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("submits rate limits through the panel action", async () => {
    const saveRateLimits = vi.fn();
    const { app, host } = await mount(
      AdminRateLimitsPanel,
      {
        busy: false,
        error: "",
        notice: "",
        rateLimits: [
          { key: "message", label: "Messages", max: "10", interval: "60" },
        ],
      },
      { saveRateLimits },
    );

    expect(host.textContent).toContain("Messages");
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(saveRateLimits).toHaveBeenCalledOnce());

    app.unmount();
  });

  it("submits instance policy through the panel action", async () => {
    const saveInstancePolicy = vi.fn();
    const { app, host } = await mount(
      AdminInstancesPanel,
      {
        busy: false,
        notice: "",
        policyError: "",
        instanceDomain: "",
        instanceReason: "",
        instanceDays: "",
        instances: [
          {
            instance: { id: 1, domain: "example.org" },
            blocked: false,
            allowed: false,
          },
        ],
      },
      {
        allowInstance: vi.fn(),
        removeInstanceAllow: vi.fn(),
        removeInstanceBlock: vi.fn(),
        saveInstancePolicy,
      },
    );

    expect(host.textContent).toContain("example.org");
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(saveInstancePolicy).toHaveBeenCalledOnce());

    app.unmount();
  });

  it("submits emoji changes through the panel action", async () => {
    const saveEmoji = vi.fn();
    const { app, host } = await mount(
      AdminEmojisPanel,
      {
        busy: false,
        notice: "",
        emojiError: "",
        editingEmoji: undefined,
        emojiKeywords: "",
        emojiImageFiles: [],
        emojiForm: {
          shortcode: "",
          category: "",
          image_url: "",
          alt_text: "",
          keywords: [],
        },
        emojis: [
          {
            custom_emoji: {
              id: 1,
              shortcode: "wave",
              category: "greetings",
              image_url: "https://example.test/wave.png",
              alt_text: "wave",
            },
            keywords: [],
          },
        ],
      },
      {
        clearEmojiForm: vi.fn(),
        deleteEmoji: vi.fn(),
        editEmoji: vi.fn(),
        saveEmoji,
      },
    );

    expect(host.textContent).toContain("wave");
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(saveEmoji).toHaveBeenCalledOnce());

    app.unmount();
  });

  it("submits OAuth provider changes through the panel action", async () => {
    const saveProvider = vi.fn();
    const { app, host } = await mount(
      AdminAuthenticationPanel,
      {
        busy: false,
        notice: "",
        oauthError: "",
        editingProvider: undefined,
        oauthForm: {
          display_name: "",
          issuer: "",
          authorization_endpoint: "",
          token_endpoint: "",
          userinfo_endpoint: "",
          id_claim: "sub",
          client_id: "",
          client_secret: "",
          scopes: "openid email",
          auto_verify_email: false,
          account_linking_enabled: false,
          use_pkce: true,
          enabled: true,
          username_claim: "",
        },
        providers: [
          {
            id: 1,
            display_name: "Example ID",
            issuer: "https://id.example",
            authorization_endpoint: "https://id.example/auth",
            token_endpoint: "https://id.example/token",
            userinfo_endpoint: "https://id.example/userinfo",
            id_claim: "sub",
            client_id: "client",
            scopes: "openid email",
            auto_verify_email: true,
            account_linking_enabled: true,
            use_pkce: true,
            enabled: true,
          },
        ],
      },
      {
        clearProviderForm: vi.fn(),
        deleteProvider: vi.fn(),
        editProvider: vi.fn(),
        saveProvider,
      },
    );

    expect(host.textContent).toContain("Example ID");
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(saveProvider).toHaveBeenCalledOnce());

    app.unmount();
  });
});
