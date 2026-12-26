import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, reactive } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _ImageComponent as Image,
  _ImagePreviewComponent as ImagePreview,
  _InputComponent as Input,
  _SegmentedButtonsComponent as SegmentedButtons,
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
  app.component("var-segmented-buttons", SegmentedButtons);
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
    const changeInstanceKind = vi.fn();
    const searchInstances = vi.fn();
    const { app, host } = await mount(
      AdminInstancesPanel,
      {
        busy: false,
        notice: "",
        policyError: "",
        instanceKind: "all",
        instanceDomainFilter: "",
        instancesPrevPage: undefined,
        instancesNextPage: undefined,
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
        changeInstanceKind,
        changeInstancesPage: vi.fn(),
        searchInstances,
        saveInstancePolicy,
      },
    );

    expect(host.textContent).toContain("example.org");
    const segmented = host.querySelector(
      ".instance-controls .var-segmented-buttons",
    ) as
      | (HTMLElement & {
          __vueParentComponent?: {
            emit: (event: string, value: unknown) => void;
          };
        })
      | null;
    segmented?.__vueParentComponent?.emit("update:modelValue", "blocked");
    await vi.waitFor(() =>
      expect(changeInstanceKind).toHaveBeenCalledWith("blocked"),
    );
    const searchInput = host.querySelector(".instance-search .var-input") as
      | (HTMLElement & {
          __vueParentComponent?: {
            emit: (event: string, value: unknown) => void;
          };
        })
      | null;
    searchInput?.__vueParentComponent?.emit("update:modelValue", "example");
    host
      .querySelector(".instance-search")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(searchInstances).toHaveBeenCalledOnce());
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(saveInstancePolicy).toHaveBeenCalledOnce());

    app.unmount();
  });

  it("drives instance pagination from the shared cursor state", async () => {
    const changeInstancesPage = vi.fn();
    const retryInstances = vi.fn();
    const settings = reactive({
      busy: false,
      notice: "",
      policyError: "",
      instanceKind: "all",
      instanceDomainFilter: "",
      instancesPrevPage: undefined,
      instancesNextPage: "next-page",
      instancesLoading: false,
      instancesError: "",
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
    });
    const { app, host } = await mount(AdminInstancesPanel, settings, {
      allowInstance: vi.fn(),
      removeInstanceAllow: vi.fn(),
      removeInstanceBlock: vi.fn(),
      changeInstanceKind: vi.fn(),
      changeInstancesPage,
      retryInstances,
      searchInstances: vi.fn(),
      saveInstancePolicy: vi.fn(),
    });

    expect(host.textContent).toContain("example.org");
    const next = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    expect(next()?.disabled).toBe(false);
    next()?.click();
    await vi.waitFor(() =>
      expect(changeInstancesPage).toHaveBeenCalledWith("next-page", {
        append: false,
      }),
    );

    settings.instancesLoading = true;
    await vi.waitFor(() => expect(next()?.disabled).toBe(true));

    settings.instancesLoading = false;
    settings.instancesError = "Instance page failed";
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Instance page failed",
      ),
    );
    Array.from(host.querySelectorAll("button"))
      .find(button => button.textContent?.includes("Retry"))
      ?.click();
    await vi.waitFor(() => expect(retryInstances).toHaveBeenCalledOnce());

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

  it("fills the OAuth form from a provider preset", async () => {
    const settings = {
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
      providers: [],
    };
    const { app, host } = await mount(AdminAuthenticationPanel, settings, {
      clearProviderForm: vi.fn(),
      deleteProvider: vi.fn(),
      editProvider: vi.fn(),
      saveProvider: vi.fn(),
    });

    const github = Array.from(host.querySelectorAll("button")).find(button =>
      button.textContent?.includes("GitHub"),
    );
    expect(github).toBeDefined();
    github?.click();
    await vi.waitFor(() =>
      expect(settings.oauthForm.issuer).toBe("https://github.com/"),
    );
    expect(settings.oauthForm.token_endpoint).toBe(
      "https://github.com/login/oauth/access_token",
    );

    app.unmount();
  });
});
