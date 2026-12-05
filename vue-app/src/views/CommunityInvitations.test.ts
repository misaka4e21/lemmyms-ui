import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import { _ButtonComponent as Button, _CardComponent as Card } from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import CommunityInvitations from "./CommunityInvitations.vue";
import { createLocalization } from "../services/localization";
import { clearUnreadCounts } from "../services/unread";
import { lemmyApi } from "../services/api";

const invitation = {
  id: 1,
  community_id: 5,
  recipient_id: 2,
  issuer_id: 9,
  status: "pending",
  published_at: "2026-12-05T00:00:00Z",
  communityName: "News",
  issuerName: "Mod",
};

const success = <T>(data: T) => ({ state: "success", data }) as never;

async function mountInvitations(invitations: Array<Record<string, unknown>>) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/community_invitations",
        component: CommunityInvitations,
        meta: { routeData: { data: { invitations } } },
      },
    ],
  });
  await router.push("/community_invitations");
  await router.isReady();
  const localization = await createLocalization("en");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(CommunityInvitations);
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.provide("i18n", localization);
  app.use(router);
  app.mount(host);
  return { app, host, router };
}

afterEach(() => {
  document.body.innerHTML = "";
  clearUnreadCounts();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("community invitations page", () => {
  it("lists invitations with community and issuer names", async () => {
    const { app, host, router } = await mountInvitations([
      invitation,
      { ...invitation, id: 2, communityName: "Other", issuerName: undefined },
    ]);
    expect(host.textContent).toContain("News");
    expect(host.textContent).toContain("Mod");
    expect(host.textContent).toContain("Remote community moderator");
    app.unmount();
    router.options.history.destroy();
  });

  it("accepts an invitation, removes the row and refreshes unread counts", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ added: true, invitation: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(lemmyApi, "getUnreadCounts").mockResolvedValue(
      success({ notification_count: 0, community_invitation_count: 0 }),
    );
    const { app, host, router } = await mountInvitations([invitation]);

    const accept = Array.from(host.querySelectorAll("button")).find(button =>
      button.textContent?.includes("Accept"),
    );
    accept?.click();

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v4/community/invitation/respond",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ invitation_id: 1, accept: true }),
        }),
      ),
    );
    await vi.waitFor(() => expect(host.textContent).not.toContain("News"));
    expect(host.textContent).toContain("Invitation accepted.");

    app.unmount();
    router.options.history.destroy();
  });

  it("keeps the row and shows the error when a response fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "No permission" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const { app, host, router } = await mountInvitations([invitation]);

    const decline = Array.from(host.querySelectorAll("button")).find(button =>
      button.textContent?.includes("Decline"),
    );
    decline?.click();

    await vi.waitFor(() => expect(host.textContent).toContain("No permission"));
    expect(host.textContent).toContain("News");

    app.unmount();
    router.options.history.destroy();
  });

  it("shows an empty state", async () => {
    const { app, host, router } = await mountInvitations([]);
    expect(host.textContent).toContain("No pending invitations.");
    app.unmount();
    router.options.history.destroy();
  });
});
