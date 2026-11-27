import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";

import InvitationManager from "./InvitationManager.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("registration invitations", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("creates and revokes invitation links when registration requires an invite", async () => {
    vi.spyOn(lemmyApi, "getSite").mockResolvedValue(
      success({
        site_view: {
          local_site: {
            registration_mode: "require_invitation",
            max_invites_per_user_allowed: 10,
          },
        },
      }),
    );
    vi.spyOn(lemmyApi, "listRegistrationInvitations").mockResolvedValue(
      success({ items: [] }),
    );
    const create = vi
      .spyOn(lemmyApi, "createRegistrationInvitation")
      .mockResolvedValue(
        success({
          invite: {
            id: 5,
            token: "invite-token",
            uses_count: 0,
            published_at: "2026-01-01T00:00:00Z",
          },
        }),
      );
    const revoke = vi
      .spyOn(lemmyApi, "revokeRegistrationInvitation")
      .mockResolvedValue(success({ success: true }));
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(InvitationManager);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", localization);
    app.mount(host);

    const button = (label: string) =>
      Array.from(host.querySelectorAll("button")).find(item =>
        item.textContent?.includes(label),
      );
    await vi.waitFor(() => expect(button("Create invite")).toBeDefined());
    button("Create invite")?.click();
    await vi.waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        max_uses: undefined,
        expires_at: undefined,
      }),
    );
    await vi.waitFor(() => expect(button("Revoke")).toBeDefined());
    button("Revoke")?.click();
    await vi.waitFor(() =>
      expect(revoke).toHaveBeenCalledWith({ token: "invite-token" }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain("You have no active invites."),
    );

    app.unmount();
  });
});
