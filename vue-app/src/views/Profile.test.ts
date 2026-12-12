import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SegmentedButtonComponent as SegmentedButton,
  _SegmentedButtonsComponent as SegmentedButtons,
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

async function openProfileMore(host: HTMLElement) {
  const more = host.querySelector<HTMLButtonElement>(".profile-more-button");
  expect(more).not.toBeNull();
  more?.click();
  await vi.waitFor(() =>
    expect(document.body.querySelector(".profile-more-menu")).not.toBeNull(),
  );
}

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

  it("lets administrators view a local user's registration answer", async () => {
    const request = vi
      .spyOn(lemmyApi, "getRegistrationApplication")
      .mockResolvedValue(
        success({
          registration_application: {
            registration_application: { answer: "Hello **moderators**" },
          },
        }),
      );
    const localData = structuredClone(routeData);
    Object.assign(localData.data.person.person_view.person, {
      local: true,
      matrix_user_id: "@alice:example.test",
    });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/u/:name",
          component: Profile,
          meta: { routeData: localData },
        },
        { path: "/modlog", component: { template: "<div />" } },
      ],
    });
    await router.push("/u/alice");
    await router.isReady();
    const app = createApp(Profile);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    await openProfileMore(host);
    expect(
      document.body.querySelector('a[href="/modlog?userId=5"]'),
    ).not.toBeNull();
    expect(
      document.body.querySelector(
        'a[href="https://matrix.to/#/%40alice%3Aexample.test"]',
      ),
    ).not.toBeNull();
    const button = Array.from(document.body.querySelectorAll("button")).find(
      item => item.textContent?.includes("View registration"),
    );
    expect(button).toBeDefined();
    button?.click();
    await vi.waitFor(() =>
      expect(request).toHaveBeenCalledWith({ person_id: 5 }),
    );
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('[role="dialog"] strong')?.textContent,
      ).toBe("moderators"),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("shows an empty state when the user has no registration application", async () => {
    const missing = Object.assign(new Error("not_found"), {
      name: "not_found",
      status: 404,
    });
    const request = vi
      .spyOn(lemmyApi, "getRegistrationApplication")
      .mockResolvedValue({ state: "failed", err: missing } as never);
    const localData = structuredClone(routeData);
    Object.assign(localData.data.person.person_view.person, { local: true });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/u/:name",
          component: Profile,
          meta: { routeData: localData },
        },
      ],
    });
    await router.push("/u/alice");
    await router.isReady();
    const app = createApp(Profile);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    await openProfileMore(host);
    const button = Array.from(document.body.querySelectorAll("button")).find(
      item => item.textContent?.includes("View registration"),
    );
    expect(button).toBeDefined();
    button?.click();
    await vi.waitFor(() =>
      expect(request).toHaveBeenCalledWith({ person_id: 5 }),
    );
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('[role="dialog"] [role="status"]')
          ?.textContent,
      ).toContain("This user has no registration application."),
    );
    expect(
      document.body.querySelector('[role="dialog"] [role="alert"]'),
    ).toBeNull();
    app.unmount();
    router.options.history.destroy();
  });

  it("hides registration for non-admins and reports request failures", async () => {
    vi.spyOn(lemmyApi, "getRegistrationApplication").mockResolvedValue({
      state: "failed",
    } as never);
    async function mount(admin: boolean, local: boolean) {
      const data = structuredClone(routeData);
      data.data.myUser.local_user_view.local_user.admin = admin;
      Object.assign(data.data.person.person_view.person, { local });
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: "/u/:name", component: Profile, meta: { routeData: data } },
        ],
      });
      await router.push("/u/alice");
      await router.isReady();
      const app = createApp(Profile);
      app.provide("i18n", await createLocalization("en"));
      app.use(router);
      const host = document.createElement("div");
      document.body.append(host);
      app.mount(host);
      const more = host.querySelector<HTMLButtonElement>(
        ".profile-more-button",
      );
      if (more) {
        more.click();
        await vi.waitFor(() =>
          expect(
            document.body.querySelector(".profile-more-menu"),
          ).not.toBeNull(),
        );
      }
      const button = Array.from(document.body.querySelectorAll("button")).find(
        item => item.textContent?.includes("View registration"),
      );
      return { app, router, button };
    }
    for (const [admin, local] of [
      [false, true],
      [true, false],
    ]) {
      const instance = await mount(admin, local);
      expect(instance.button).toBeUndefined();
      instance.app.unmount();
      instance.router.options.history.destroy();
    }
    const instance = await mount(true, true);
    instance.button?.click();
    await vi.waitFor(() =>
      expect(
        document.body.querySelector('[role="dialog"] [role="alert"]')
          ?.textContent,
      ).toBeTruthy(),
    );
    instance.app.unmount();
    instance.router.options.history.destroy();
  });

  it("bans and restores an account using the returned state", async () => {
    const data = structuredClone(routeData);
    data.data.person.person_view.is_admin = false;
    const ban = vi
      .spyOn(lemmyApi, "banPerson")
      .mockResolvedValueOnce(
        success({ person_view: { person, is_admin: false, banned: true } }),
      )
      .mockResolvedValueOnce(
        success({ person_view: { person, is_admin: false, banned: false } }),
      );
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/u/:name", component: Profile, meta: { routeData: data } },
      ],
    });
    await router.push("/u/alice");
    await router.isReady();
    const app = createApp(Profile);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    const reason = host.querySelector<HTMLInputElement>(
      'input[aria-label="Reason"]',
    );
    expect(reason).not.toBeNull();
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(reason, "Spam");
    reason?.dispatchEvent(new Event("input", { bubbles: true }));
    reason?.dispatchEvent(new Event("change", { bubbles: true }));
    const form = reason?.closest("form");
    form?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(ban).toHaveBeenCalledWith(
        expect.objectContaining({ person_id: 5, ban: true, reason: "Spam" }),
      ),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('input[aria-label="Reason"]')).toBeNull(),
    );
    form?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() =>
      expect(ban).toHaveBeenLastCalledWith(
        expect.objectContaining({
          person_id: 5,
          ban: false,
          remove_or_restore_data: true,
        }),
      ),
    );
    app.unmount();
    router.options.history.destroy();
  });

  it("shows followed communities on the current user's profile", async () => {
    const data = structuredClone(routeData);
    data.data.isMe = true;
    Object.assign(data.data.myUser, {
      follows: [
        {
          community: {
            id: 8,
            name: "news",
            title: "News",
            local: false,
            ap_id: "https://remote.test/c/news",
          },
        },
      ],
    });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/u/:name", component: Profile, meta: { routeData: data } },
        { path: "/c/:name", component: { template: "<div />" } },
        { path: "/settings", component: { template: "<div />" } },
      ],
    });
    await router.push("/u/alice");
    await router.isReady();
    const app = createApp(Profile);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(
      host.querySelector('a[href="/c/news%40remote.test"]')?.textContent,
    ).toContain("News");
    app.unmount();
    router.options.history.destroy();
  });

  it("offers uploads only on the current user's profile and clears the collection filter", async () => {
    const otherRouter = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/u/:name", component: Profile, meta: { routeData } }],
    });
    await otherRouter.push("/u/alice");
    await otherRouter.isReady();
    const otherApp = createApp(Profile);
    otherApp.component("var-segmented-buttons", SegmentedButtons);
    otherApp.component("var-segmented-button", SegmentedButton);
    otherApp.provide("i18n", await createLocalization("en"));
    otherApp.use(otherRouter);
    const otherHost = document.createElement("div");
    document.body.append(otherHost);
    otherApp.mount(otherHost);
    expect(otherHost.textContent).toContain("Comments");
    expect(otherHost.textContent).not.toContain("Uploads");
    otherApp.unmount();
    otherRouter.options.history.destroy();

    const ownData = structuredClone(routeData);
    ownData.data.isMe = true;
    const ownRouter = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/u/:name", component: Profile, meta: { routeData: ownData } },
      ],
    });
    await ownRouter.push("/u/alice?viewType=saved&contentType=posts");
    await ownRouter.isReady();
    const ownApp = createApp(Profile);
    ownApp.component("var-segmented-buttons", SegmentedButtons);
    ownApp.component("var-segmented-button", SegmentedButton);
    ownApp.provide("i18n", await createLocalization("en"));
    ownApp.use(ownRouter);
    const ownHost = document.createElement("div");
    document.body.append(ownHost);
    ownApp.mount(ownHost);
    const uploadsButton = Array.from(ownHost.querySelectorAll("button")).find(
      button => button.textContent?.trim() === "Uploads",
    );
    expect(uploadsButton).toBeDefined();
    uploadsButton?.click();
    await vi.waitFor(() =>
      expect(ownRouter.currentRoute.value.query.contentType).toBe("uploads"),
    );
    expect(ownRouter.currentRoute.value.query.viewType).toBeUndefined();
    ownApp.unmount();
    ownRouter.options.history.destroy();
  });

  it("loads an existing personal note into the editor", async () => {
    const data = structuredClone(routeData);
    Object.assign(data.data.person.person_view, {
      person_actions: { note: "Existing note" },
    });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/u/:name", component: Profile, meta: { routeData: data } },
      ],
    });
    await router.push("/u/alice");
    await router.isReady();
    const app = createApp(Profile);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    const host = document.createElement("div");
    document.body.append(host);
    app.mount(host);
    expect(
      host.querySelector<HTMLInputElement>(
        'input[aria-label="Create user note"]',
      )?.value,
    ).toBe("Existing note");
    app.unmount();
    router.options.history.destroy();
  });
});
