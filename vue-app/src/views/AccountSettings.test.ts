import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
  _UploaderComponent as Uploader,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import AccountSettings from "./AccountSettings.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

const baseLocalUser = {
  id: 4,
  theme: "light",
  interface_language: "en",
  default_listing_type: "local",
  post_listing_mode: "list",
  default_post_sort_type: "active",
  default_comment_sort_type: "hot",
  default_items_per_page: 20,
  show_nsfw: true,
  blur_nsfw: false,
  show_avatars: true,
  show_media: true,
  low_bandwidth_mode: "auto",
  show_read_posts: true,
  show_bot_accounts: true,
  send_notifications_to_email: false,
  open_links_in_new_tab: false,
  infinite_scroll_enabled: false,
  animated_images_enabled: true,
  private_messages_enabled: true,
  collapse_bot_comments: false,
  show_score: true,
  show_upvotes: true,
  show_downvotes: "show",
  show_upvote_percentage: true,
  auto_mark_fetched_posts_as_read: false,
  hide_posts_with_media: false,
  show_person_votes: false,
  totp_2fa_enabled: false,
};

function settingsData(preference?: string) {
  return {
    myUser: {
      local_user_view: {
        local_user: {
          ...baseLocalUser,
          ...(preference
            ? { community_invitation_preference: preference }
            : {}),
        },
        person: {
          id: 4,
          name: "alice",
          display_name: "Alice",
          bot_account: false,
          avatar: undefined,
          banner: undefined,
        },
      },
      person_blocks: [],
      community_blocks: [],
      instance_communities_blocks: [],
      instance_persons_blocks: [],
      discussion_languages: [],
      keyword_blocks: [],
      moderates: [],
      multi_community_follows: [],
      follows: [],
    },
    allLanguages: [],
  };
}

async function mountSettings(preference?: string) {
  const settings = vi
    .spyOn(lemmyApi, "saveUserSettings")
    .mockResolvedValue(success({}));
  vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
    success({
      site_view: {
        local_site: {
          registration_mode: "closed",
          max_invites_per_user_allowed: 0,
        },
      },
    }),
  );
  const data = settingsData(preference);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/settings",
        component: AccountSettings,
        meta: { routeData: { data } },
      } as never,
      { path: "/:pathMatch(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/settings");
  await router.isReady();
  const localization = await createLocalization("en");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(AccountSettings);
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-input", Input);
  app.component("var-option", Option);
  app.component("var-select", Select);
  app.component("var-checkbox", Checkbox);
  app.component("var-uploader", Uploader);
  app.provide("i18n", localization);
  app.use(router);
  app.mount(host);
  await vi.waitFor(() =>
    expect(host.querySelector("h1")?.textContent).toContain("Settings"),
  );
  return { settings, host, app, router, localization };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("account settings", () => {
  it("saves a persisted community invitation preference", async () => {
    const { settings, host, app, router, localization } =
      await mountSettings("allow_additions");
    expect(host.textContent).toContain("Community invitations");
    expect(host.textContent).toContain(
      "Allow invitations and direct additions",
    );
    const nsfwToggle = Array.from(
      host.querySelectorAll<HTMLElement>('[role="checkbox"]'),
    ).find(input =>
      input
        .closest("label")
        ?.textContent?.includes(localization.t("show_nsfw")),
    );
    nsfwToggle?.click();
    const saveButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Save"),
    );
    saveButton?.click();
    await vi.waitFor(() =>
      expect(settings).toHaveBeenCalledWith(
        expect.objectContaining({
          show_nsfw: false,
          interface_language: "en",
          community_invitation_preference: "allow_additions",
        }),
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });

  it("defaults to invitation only and saves that default", async () => {
    const { settings, host, app, router } = await mountSettings();
    expect(host.textContent).toContain("Allow invitations only");
    const saveButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Save"),
    );
    saveButton?.click();
    await vi.waitFor(() =>
      expect(settings).toHaveBeenCalledWith(
        expect.objectContaining({
          community_invitation_preference: "invitation_only",
        }),
      ),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
