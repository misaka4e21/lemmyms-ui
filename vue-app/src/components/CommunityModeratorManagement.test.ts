import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _SpaceComponent as Space,
  _IconComponent as Icon,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";
import type { GetCommunityResponse } from "lemmy-js-client";

import CommunityModeratorManagement from "./CommunityModeratorManagement.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { clearSession, loadCurrentUser } from "../services/session";

const { dialog } = vi.hoisted(() => ({
  dialog: vi.fn().mockResolvedValue("confirm"),
}));
vi.mock("@varlet/ui", async importOriginal => {
  const actual = await importOriginal<typeof import("@varlet/ui")>();
  return { ...actual, Dialog: Object.assign(dialog, { install: vi.fn() }) };
});

const owner = {
  id: 1,
  name: "owner",
  display_name: "Owner",
  published_at: "2026-01-01T00:00:00Z",
};
const moderator = {
  id: 2,
  name: "mod",
  display_name: "Mod",
  published_at: "2026-01-02T00:00:00Z",
};
const community = {
  community_view: { community: { id: 7, name: "test" }, can_mod: true },
  moderators: [
    { moderator: owner, community: { id: 7, name: "test" } },
    { moderator, community: { id: 7, name: "test" } },
  ],
} as unknown as GetCommunityResponse;
const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("community moderator management", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    dialog.mockReset().mockResolvedValue("confirm");
    vi.restoreAllMocks();
    clearSession();
  });

  it("shows role-dependent actions and updates the moderator order after transfer", async () => {
    vi.spyOn(lemmyApi, "getMyUser").mockResolvedValue(
      success({
        local_user_view: {
          person: owner,
          local_user: { id: 1, admin: false },
        },
      }),
    );
    await loadCurrentUser();
    const updated = {
      ...community,
      moderators: [community.moderators[1], community.moderators[0]],
    };
    const transfer = vi
      .spyOn(lemmyApi, "transferCommunity")
      .mockResolvedValue(success(updated));
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CommunityModeratorManagement, { community });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-space", Space);
    app.component("var-icon", Icon);
    app.provide("i18n", await createLocalization("en"));
    app.use(router);
    app.mount(host);

    expect(host.textContent).toContain("Owner");
    expect(host.textContent).toContain("Mod");
    const transferButton = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Transfer community"]',
    );
    expect(transferButton).toBeDefined();
    expect(
      host.querySelectorAll('button[aria-label="Remove as mod"]'),
    ).toHaveLength(1);

    transferButton?.click();
    await vi.waitFor(() =>
      expect(transfer).toHaveBeenCalledWith({ community_id: 7, person_id: 2 }),
    );
    await vi.waitFor(() =>
      expect(
        host.querySelector('button[aria-label="Transfer community"]'),
      ).toBeNull(),
    );
    expect(host.textContent).toContain("Leave mod team");

    app.unmount();
    router.options.history.destroy();
  });
});
