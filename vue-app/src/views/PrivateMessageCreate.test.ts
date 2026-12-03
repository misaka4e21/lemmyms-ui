import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import {
  _ButtonComponent as Button,
  _CardComponent as Card,
  _InputComponent as Input,
  _TabsComponent as Tabs,
  _TabComponent as Tab,
} from "@varlet/ui";
import { createMemoryHistory, createRouter } from "vue-router";

import PrivateMessageCreate from "./PrivateMessageCreate.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

describe("private message composer", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("sends a message to the selected account", async () => {
    const create = vi
      .spyOn(lemmyApi, "createPrivateMessage")
      .mockResolvedValue({
        state: "success",
        data: { private_message_view: {} },
      } as never);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/create_private_message/8",
          component: PrivateMessageCreate,
          meta: {
            routeData: {
              data: {
                person_view: {
                  person: { id: 8, name: "bob", display_name: "Bob" },
                },
                site: {
                  site_view: { local_site: { image_upload_disabled: true } },
                },
              },
            },
          },
        } as never,
        { path: "/notifications", component: { template: "<div />" } },
      ],
    });
    await router.push("/create_private_message/8");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(PrivateMessageCreate);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-tabs", Tabs);
    app.component("var-tab", Tab);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    const textarea = host.querySelector("textarea");
    expect(textarea).not.toBeNull();
    expect(
      host.querySelector<HTMLInputElement>('input[type="file"]')?.disabled,
    ).toBe(true);
    if (textarea) {
      textarea.value = "Hello Bob";
      textarea.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "insertText",
          data: "Hello Bob",
        }),
      );
    }
    await nextTick();
    const send = Array.from(host.querySelectorAll("button")).find(button =>
      button.textContent?.includes("Send"),
    );
    send?.click();
    await vi.waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        recipient_id: 8,
        content: "Hello Bob",
      }),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("Message sent"));
    app.unmount();
    router.options.history.destroy();
  });
});
