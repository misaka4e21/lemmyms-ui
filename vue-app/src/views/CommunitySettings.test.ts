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

import CommunitySettings from "./CommunitySettings.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

const community = {
  id: 8,
  name: "policy",
  title: "Policy",
  local: true,
  nsfw: false,
  visibility: "private",
  access_policy: "public",
  require_login: false,
  federated: true,
  directory_visible: true,
  hide_from_aggregate_feeds: false,
  join_policy: "approval",
  posting_restricted_to_mods: false,
  post_upvotes: "all",
  post_downvotes: "all",
  comment_upvotes: "all",
  comment_downvotes: "all",
};

describe("community settings", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("loads policy fields when legacy visibility is the conservative value", async () => {
    const edit = vi.spyOn(lemmyApi, "editCommunity").mockResolvedValue(
      success({
        community_view: { community },
        discussion_languages: [],
      }),
    );
    const data = {
      community: {
        community_view: {
          community,
          can_mod: true,
          community_actions: {},
          tags: [],
        },
        moderators: [],
        discussion_languages: [],
      },
      site: {
        all_languages: [],
        site_view: { local_site: {} },
      },
      followers: { items: [] },
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/c/:name/settings",
          component: CommunitySettings,
          meta: { routeData: { data } },
        },
        { path: "/c/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/c/policy/settings");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CommunitySettings);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.component("var-checkbox", Checkbox);
    app.component("var-uploader", Uploader);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    await vi.waitFor(() =>
      expect(host.querySelector("h1")?.textContent).toContain(
        "Community settings",
      ),
    );
    expect(host.textContent).toContain("Public");
    expect(host.textContent).toContain("Approval required");

    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(edit).toHaveBeenCalled());
    const request = edit.mock.calls[0][0];
    expect(request).toMatchObject({
      community_id: 8,
      policy: {
        access_policy: "public",
        require_login: false,
        federated: true,
        directory_visible: true,
        hide_from_aggregate_feeds: false,
        join_policy: "approval",
      },
    });
    expect(request).not.toHaveProperty("visibility");

    app.unmount();
    router.options.history.destroy();
  });
});
