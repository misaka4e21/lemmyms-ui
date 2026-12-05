import { describe, expect, it } from "vitest";
import {
  communityPolicy,
  communityPolicyWarnings,
  defaultCommunityPolicy,
  setCommunityAccessPolicy,
  validCommunityPolicy,
} from "./communityPolicy";

describe("community policy", () => {
  it("returns creation defaults", () => {
    expect(defaultCommunityPolicy()).toEqual({
      access_policy: "public",
      require_login: false,
      federated: true,
      directory_visible: true,
      hide_from_aggregate_feeds: false,
      join_policy: "open",
    });
    expect(defaultCommunityPolicy(false).federated).toBe(false);
  });

  it("reads independent policy fields from a community response", () => {
    expect(
      communityPolicy({
        access_policy: "private",
        require_login: true,
        federated: false,
        directory_visible: false,
        hide_from_aggregate_feeds: true,
        join_policy: "closed",
        visibility: "public",
      }),
    ).toEqual({
      access_policy: "private",
      require_login: true,
      federated: false,
      directory_visible: false,
      hide_from_aggregate_feeds: true,
      join_policy: "closed",
    });
  });

  it("rejects private access with open joining", () => {
    expect(
      validCommunityPolicy({
        ...defaultCommunityPolicy(),
        access_policy: "private",
        join_policy: "open",
      }),
    ).toBe(false);
    expect(
      validCommunityPolicy({
        ...defaultCommunityPolicy(),
        access_policy: "private",
        join_policy: "approval",
      }),
    ).toBe(true);
    expect(
      validCommunityPolicy({
        ...defaultCommunityPolicy(),
        access_policy: "public",
        join_policy: "open",
      }),
    ).toBe(true);
  });

  it("switches private access to approval when joining was open", () => {
    const policy = {
      ...defaultCommunityPolicy(),
      join_policy: "open" as const,
    };
    expect(setCommunityAccessPolicy(policy, "private")).toEqual({
      ...policy,
      access_policy: "private",
      join_policy: "approval",
    });
    expect(setCommunityAccessPolicy(policy, "unlisted").join_policy).toBe(
      "open",
    );
  });

  it("warns only when federation and required login are both enabled", () => {
    const policy = defaultCommunityPolicy();
    expect(communityPolicyWarnings(policy)).toEqual([]);
    expect(
      communityPolicyWarnings({
        ...policy,
        federated: true,
        require_login: true,
      }),
    ).toEqual(["community_federation_login_warning"]);
    expect(
      communityPolicyWarnings({
        ...policy,
        federated: false,
        require_login: true,
      }),
    ).toEqual([]);
    expect(
      communityPolicyWarnings({
        ...policy,
        federated: true,
        require_login: false,
      }),
    ).toEqual([]);
  });
});
