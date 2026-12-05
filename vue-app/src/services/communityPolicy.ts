import type { CreateCommunity, EditCommunity } from "lemmy-js-client";

export type CommunityAccessPolicy = "public" | "unlisted" | "private";
export type CommunityJoinPolicy = "open" | "approval" | "closed";

export type CommunityPolicy = {
  access_policy: CommunityAccessPolicy;
  require_login: boolean;
  federated: boolean;
  directory_visible: boolean;
  hide_from_aggregate_feeds: boolean;
  join_policy: CommunityJoinPolicy;
};

export type CommunityMutationWithPolicy<
  T extends CreateCommunity | EditCommunity,
> = T & {
  policy: CommunityPolicy;
};

export type CommunityPolicyWarning = "community_federation_login_warning";

export function defaultCommunityPolicy(federated = true): CommunityPolicy {
  return {
    access_policy: "public",
    require_login: false,
    federated,
    directory_visible: true,
    hide_from_aggregate_feeds: false,
    join_policy: "open",
  };
}

export function communityPolicy(community?: object): CommunityPolicy {
  const source = (community ?? {}) as Partial<CommunityPolicy>;
  return {
    access_policy: source.access_policy ?? "public",
    require_login: source.require_login ?? false,
    federated: source.federated ?? true,
    directory_visible: source.directory_visible ?? true,
    hide_from_aggregate_feeds: source.hide_from_aggregate_feeds ?? false,
    join_policy: source.join_policy ?? "open",
  };
}

export function setCommunityAccessPolicy(
  policy: CommunityPolicy,
  access: CommunityAccessPolicy,
): CommunityPolicy {
  return {
    ...policy,
    access_policy: access,
    join_policy:
      access === "private" && policy.join_policy === "open"
        ? "approval"
        : policy.join_policy,
  };
}

export function validCommunityPolicy(policy: CommunityPolicy): boolean {
  return policy.access_policy !== "private" || policy.join_policy !== "open";
}

export function communityPolicyWarnings(
  policy: CommunityPolicy,
): CommunityPolicyWarning[] {
  return policy.federated && policy.require_login
    ? ["community_federation_login_warning"]
    : [];
}
