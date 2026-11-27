import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import PersonalBlocks from "./PersonalBlocks.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

const success = <T>(data: T) => ({ state: "success", data }) as never;

describe("personal block controls", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("unblocks accounts, communities, and instance scopes through their API actions", async () => {
    const person = vi
      .spyOn(lemmyApi, "blockPerson")
      .mockResolvedValue(success({ person_view: { person: { id: 7 } } }));
    const community = vi
      .spyOn(lemmyApi, "blockCommunity")
      .mockResolvedValue(success({ community_view: { community: { id: 8 } } }));
    const instanceCommunities = vi
      .spyOn(lemmyApi, "userBlockInstanceCommunities")
      .mockResolvedValue(success({ success: true }));
    const instancePersons = vi
      .spyOn(lemmyApi, "userBlockInstancePersons")
      .mockResolvedValue(success({ success: true }));
    const user = {
      person_blocks: [{ id: 7, name: "muted" }],
      community_blocks: [{ id: 8, name: "quiet", title: "Quiet" }],
      instance_communities_blocks: [{ id: 9, domain: "communities.example" }],
      instance_persons_blocks: [{ id: 10, domain: "people.example" }],
    };
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/u/:name", component: { template: "<div />" } },
        { path: "/c/:name", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(PersonalBlocks, { user });
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);
    await nextTick();

    const clickUnblock = (label: string) => {
      const row = Array.from(host.querySelectorAll("li")).find(item =>
        item.textContent?.includes(label),
      );
      row?.querySelector("button")?.click();
    };
    await vi.waitFor(() => expect(host.querySelectorAll("li")).toHaveLength(4));
    clickUnblock("muted");
    await vi.waitFor(() => expect(person).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(host.querySelectorAll("li")).toHaveLength(3));
    clickUnblock("Quiet");
    await vi.waitFor(() => expect(community).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(host.querySelectorAll("li")).toHaveLength(2));
    clickUnblock("communities.example");
    await vi.waitFor(() => expect(instanceCommunities).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(host.querySelectorAll("li")).toHaveLength(1));
    clickUnblock("people.example");
    await vi.waitFor(() => expect(instancePersons).toHaveBeenCalledOnce());

    expect(person).toHaveBeenCalledWith({ person_id: 7, block: false });
    expect(community).toHaveBeenCalledWith({ community_id: 8, block: false });
    expect(instanceCommunities).toHaveBeenCalledWith({
      instance_id: 9,
      block: false,
    });
    expect(instancePersons).toHaveBeenCalledWith({
      instance_id: 10,
      block: false,
    });
    app.unmount();
    router.options.history.destroy();
  });
});
