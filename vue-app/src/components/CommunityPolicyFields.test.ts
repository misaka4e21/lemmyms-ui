import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick, reactive } from "vue";
import {
  _CheckboxComponent as Checkbox,
  _OptionComponent as Option,
  _SelectComponent as Select,
} from "@varlet/ui";

import CommunityPolicyFields from "./CommunityPolicyFields.vue";
import { createLocalization } from "../services/localization";
import {
  defaultCommunityPolicy,
  type CommunityPolicy,
} from "../services/communityPolicy";

const mountedApps: Array<ReturnType<typeof createApp>> = [];

afterEach(() => {
  mountedApps.splice(0).forEach(app => app.unmount());
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function mountPolicy(policy: CommunityPolicy) {
  const localization = await createLocalization("en");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(CommunityPolicyFields, {
    modelValue: policy,
  });
  app.component("var-checkbox", Checkbox);
  app.component("var-select", Select);
  app.component("var-option", Option);
  app.provide("i18n", localization);
  app.mount(host);
  mountedApps.push(app);
  return host;
}

describe("community policy fields", () => {
  it("shows the independent policy controls", async () => {
    const host = await mountPolicy(defaultCommunityPolicy());
    expect(host.textContent).toContain("Community policy");
    expect(host.textContent).toContain("Access");
    expect(host.textContent).toContain("Joining");
    expect(host.textContent).toContain("Allow federation");
    expect(host.textContent).toContain("Require login to browse");
  });

  it("switches private access away from open joining", async () => {
    const policy = reactive(defaultCommunityPolicy());
    const host = await mountPolicy(policy);
    const access = host.querySelector<HTMLElement>('[aria-label="Access"]');
    const accessTarget = (access?.closest(".var-select") ??
      access) as HTMLElement | null;
    accessTarget?.click();
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("Private"),
    );
    const privateOption = Array.from(
      document.body.querySelectorAll<HTMLElement>(".var-option"),
    ).find(option => option.textContent?.trim() === "Private");
    privateOption?.click();
    await nextTick();
    expect(policy.access_policy).toBe("private");
    expect(policy.join_policy).toBe("approval");
  });

  it("shows the private community guidance", async () => {
    const host = await mountPolicy({
      ...defaultCommunityPolicy(),
      access_policy: "private",
      join_policy: "approval",
    });
    expect(host.textContent).toContain("manually approved");
    expect(host.textContent).toContain("sidebar of private communities");
  });

  it("warns when federation and required login are both enabled", async () => {
    const policy = reactive({
      ...defaultCommunityPolicy(),
      federated: true,
      require_login: true,
    });
    const host = await mountPolicy(policy);
    expect(host.textContent).toContain("only to accepted followers");
    policy.require_login = false;
    await nextTick();
    expect(host.textContent).not.toContain("only to accepted followers");
  });
});
