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

import RegistrationApplications from "./RegistrationApplications.vue";
import { createLocalization } from "../services/localization";
import { lemmyApi } from "../services/api";

describe("registration applications", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("allows an administrator to approve an application", async () => {
    const approve = vi
      .spyOn(lemmyApi, "approveRegistrationApplication")
      .mockResolvedValue({ state: "success", data: {} } as never);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/registration_applications",
          component: RegistrationApplications,
          meta: {
            routeData: {
              data: {
                items: [
                  {
                    registration_application: {
                      id: 4,
                      answer: "I would like to join.",
                      published_at: "2026-01-01T00:00:00.000Z",
                    },
                    creator_local_user: { accepted_application: false },
                    creator: { name: "new_user", display_name: "New User" },
                  },
                ],
                myUser: { local_user_view: { local_user: { admin: true } } },
                view: "unread",
              },
            },
          },
        },
      ] as never,
    });
    await router.push("/registration_applications");
    await router.isReady();
    const localization = await createLocalization("en");
    const host = document.createElement("div");
    document.body.append(host);
    const app = createApp(RegistrationApplications);
    app.component("var-button", Button);
    app.component("var-card", Card);
    app.component("var-input", Input);
    app.component("var-option", Option);
    app.component("var-select", Select);
    app.provide("i18n", localization);
    app.use(router);
    app.mount(host);

    const button = Array.from(host.querySelectorAll("button")).find(item =>
      item.textContent?.includes("Approve"),
    );
    button?.click();
    await vi.waitFor(() =>
      expect(approve).toHaveBeenCalledWith({ id: 4, approve: true }),
    );
    await vi.waitFor(() =>
      expect(host.textContent).not.toContain("I would like to join."),
    );

    app.unmount();
    router.options.history.destroy();
  });
});
