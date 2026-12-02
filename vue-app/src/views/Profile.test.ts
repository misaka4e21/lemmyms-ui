import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import Profile from "./Profile.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const person = {
  id: 5,
  name: "alice",
  display_name: "Alice",
  ap_id: "https://example.test/u/alice",
  published_at: "2026-01-01T00:00:00Z",
  post_count: 0,
  comment_count: 0,
};
const routeData = {
  params: {},
  query: {},
  data: {
    person: {
      person_view: { person, is_admin: false, banned: false },
      moderates: [],
      multi_communities_created: [],
    },
    myUser: {
      local_user_view: {
        person: { id: 1, name: "admin" },
        local_user: { id: 1, admin: true },
      },
    },
    isMe: false,
    viewType: "all",
    contentType: "all",
    items: { items: [] },
  },
};
const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("profile administration actions", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("saves user notes and changes administrator membership after backend success", async () => {
    const note = vi
      .spyOn(lemmyApi, "notePerson")
      .mockResolvedValue(success({ success: true }));
    const addAdmin = vi
      .spyOn(lemmyApi, "addAdmin")
      .mockResolvedValue(success({ admins: [] }));
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/u/:name", component: Profile, meta: { routeData } },
        { path: "/", component: { template: "<div />" } },
      ],
    });
    await router.push("/u/alice");
    await router.isReady();
    const app = createApp(Profile);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);

    const noteInput = host.querySelector<HTMLInputElement>(
      'input[aria-label="Create user note"]',
    );
    expect(noteInput).not.toBeNull();
    if (noteInput) {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(noteInput, "Known spammer");
      noteInput.dispatchEvent(new Event("input", { bubbles: true }));
      noteInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    host
      .querySelector(".profile-admin-actions form")
      ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.waitFor(() =>
      expect(note).toHaveBeenCalledWith({
        person_id: 5,
        note: "Known spammer",
      }),
    );

    const appointButton = Array.from(host.querySelectorAll("button")).find(
      button => button.textContent?.includes("Appoint as admin"),
    );
    await vi.waitFor(() => expect(appointButton?.disabled).toBe(false));
    appointButton?.click();
    await vi.waitFor(() =>
      expect(addAdmin).toHaveBeenCalledWith({ person_id: 5, added: true }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Remove as admin"),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
