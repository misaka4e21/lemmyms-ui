import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _CheckboxComponent as Checkbox,
  _InputComponent as Input,
} from "@varlet/ui";

import CommunityInviteForm from "./CommunityInviteForm.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mountForm() {
  const localization = await createLocalization("en");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(CommunityInviteForm, { communityId: 7 });
  app.component("var-button", Button);
  app.component("var-card", Card);
  app.component("var-input", Input);
  app.component("var-checkbox", Checkbox);
  app.provide("i18n", localization);
  app.mount(host);
  return { app, host };
}

function setUsername(host: HTMLElement, value: string) {
  const input = host.querySelector<HTMLInputElement>(
    'input[aria-label="Username"]',
  );
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set?.call(input, value);
  input?.dispatchEvent(new Event("input", { bubbles: true }));
}

function submit(host: HTMLElement) {
  host
    .querySelector("form")
    ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

describe("community invite form", () => {
  it("invites a user through the backend", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 9, name: "bob" } } }),
    );
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          added: false,
          invitation: { id: 3 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { app, host } = await mountForm();

    setUsername(host, "@bob@example.com");
    submit(host);
    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v4/community/invitation",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            community_id: 7,
            person_id: 9,
            add_directly: false,
          }),
        }),
      ),
    );
    expect(host.textContent).toContain("Invitation sent.");

    app.unmount();
  });

  it("reports a direct addition", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 9, name: "bob" } } }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ added: true, invitation: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const { app, host } = await mountForm();

    setUsername(host, "bob");
    const direct = Array.from(
      host.querySelectorAll<HTMLElement>('[role="checkbox"]'),
    ).find(checkbox =>
      checkbox
        .closest("label")
        ?.textContent?.includes("Add directly if the user allows it"),
    );
    direct?.click();
    submit(host);
    await vi.waitFor(() => expect(host.textContent).toContain("Member added."));

    app.unmount();
  });

  it("shows a backend rejection without reporting success", async () => {
    vi.spyOn(lemmyApi, "getPersonDetails").mockResolvedValue(
      success({ person_view: { person: { id: 9, name: "bob" } } }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ error: "Recipient rejects invitations" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );
    const { app, host } = await mountForm();

    setUsername(host, "bob");
    submit(host);
    await vi.waitFor(() =>
      expect(host.textContent).toContain("Recipient rejects invitations"),
    );
    expect(host.textContent).not.toContain("Invitation sent.");

    app.unmount();
  });
});
