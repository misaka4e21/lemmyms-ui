import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";
import type { GetCommunityResponse } from "lemmy-js-client";

import CommunityTagManagement from "./CommunityTagManagement.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";
import { clearSession } from "../services/session";

const tag = {
  id: 5,
  ap_id: "https://example.test/tag/local-news",
  name: "local-news",
  display_name: "Local news",
  summary: "News nearby",
  community_id: 7,
  published_at: "2026-01-01T00:00:00Z",
  deleted: false,
  color: "color01",
};
const community = (currentTag = tag) =>
  ({
    community_view: {
      community: { id: 7, name: "test" },
      tags: [currentTag],
    },
  }) as unknown as GetCommunityResponse;
const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("community tag management", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    clearSession();
  });

  async function mount() {
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(CommunityTagManagement, { community: community() });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-select", Select);
    app.component("var-option", Option);
    app.provide("i18n", await createLocalization("en"));
    app.mount(host);
    return { app, host };
  }

  it("saves and refreshes tags, and displays backend failures", async () => {
    vi.spyOn(lemmyApi, "getCommunity")
      .mockResolvedValueOnce(
        success(community({ ...tag, display_name: "Local updates" })),
      )
      .mockResolvedValue(
        success(community({ ...tag, display_name: "Local updates" })),
      );
    const edit = vi
      .spyOn(lemmyApi, "editCommunityTag")
      .mockResolvedValueOnce(
        success({ tag: { ...tag, display_name: "Local updates" } }),
      )
      .mockResolvedValue({
        state: "failed",
        err: new Error("Tag update denied"),
      } as never);
    const { app, host } = await mount();
    const displayName = () =>
      host.querySelector<HTMLInputElement>(
        'input[aria-label="Display name local-news"]',
      );
    await vi.waitFor(() => expect(displayName()?.value).toBe("Local news"));
    displayName()!.value = "Local updates";
    displayName()!.dispatchEvent(new Event("input", { bubbles: true }));
    const saveButton = () =>
      Array.from(host.querySelectorAll("button")).find(button =>
        button.textContent?.includes("Save"),
      );
    await vi.waitFor(() => expect(saveButton()?.disabled).toBe(false));
    saveButton()?.click();
    await vi.waitFor(() =>
      expect(edit).toHaveBeenCalledWith({
        tag_id: 5,
        display_name: "Local updates",
        summary: "News nearby",
        color: "color01",
      }),
    );
    await vi.waitFor(() => expect(displayName()?.value).toBe("Local updates"));

    const summary = host.querySelector<HTMLInputElement>(
      'input[aria-label="Summary local-news"]',
    )!;
    summary.value = "Changed summary";
    summary.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.waitFor(() => expect(saveButton()?.disabled).toBe(false));
    saveButton()?.click();
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "Tag update denied",
      ),
    );

    app.unmount();
  });
});
