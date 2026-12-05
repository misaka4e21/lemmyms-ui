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

import CommunityForm from "./CommunityForm.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("community creation form", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("submits the complete policy object without a legacy visibility value", async () => {
    const create = vi.spyOn(lemmyApi, "createCommunity").mockResolvedValue(
      success({
        community_view: { community: { id: 5, name: "newcom" } },
      }),
    );
    const data = {
      site_view: {
        local_site: {
          federation_enabled: true,
          default_post_upvotes: "all",
          default_post_downvotes: "all",
          default_comment_upvotes: "all",
          default_comment_downvotes: "all",
        },
      },
      discussion_languages: [1],
      all_languages: [{ id: 1, name: "English", code: "en" }],
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/create_community",
          component: CommunityForm,
          meta: { routeData: { data } },
        },
        { path: "/c/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/create_community");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CommunityForm);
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
        "Create community",
      ),
    );
    const nameInput = host.querySelector<HTMLInputElement>(
      'input[aria-label="Name"]',
    );
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(nameInput, "newcom");
    nameInput?.dispatchEvent(new Event("input", { bubbles: true }));
    host
      .querySelector("form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

    await vi.waitFor(() => expect(create).toHaveBeenCalled());
    const request = create.mock.calls[0][0];
    expect(request).toMatchObject({
      name: "newcom",
      policy: {
        access_policy: "public",
        require_login: false,
        federated: true,
        directory_visible: true,
        hide_from_aggregate_feeds: false,
        join_policy: "open",
      },
    });
    expect(request).not.toHaveProperty("visibility");

    app.unmount();
    router.options.history.destroy();
  });
});
