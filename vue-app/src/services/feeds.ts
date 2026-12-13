type NamedActor = {
  name: string;
  local?: boolean | null;
  ap_id?: string;
};

function sortQuery(sort?: string) {
  return sort ? `?sort=${encodeURIComponent(sort)}` : "";
}

function actorSuffix(actor: NamedActor) {
  if (actor.local !== false || !actor.ap_id) return "";
  try {
    return `@${new URL(actor.ap_id).host}`;
  } catch {
    return "";
  }
}

export function homeFeedUrl(
  listingType: string,
  sort?: string,
  feedToken?: string,
): string | undefined {
  if (listingType === "all") return `/feeds/all.xml${sortQuery(sort)}`;
  if (listingType === "local") return `/feeds/local.xml${sortQuery(sort)}`;
  if (listingType === "subscribed" && feedToken) {
    return `/feeds/front/${encodeURIComponent(feedToken)}.xml${sortQuery(sort)}`;
  }
  return undefined;
}

export function communityFeedUrl(actor: NamedActor, sort?: string) {
  return `/feeds/c/${encodeURIComponent(
    `${actor.name}${actorSuffix(actor)}`,
  )}.xml${sortQuery(sort)}`;
}

export function multiCommunityFeedUrl(actor: NamedActor, sort?: string) {
  return `/feeds/m/${encodeURIComponent(
    `${actor.name}${actorSuffix(actor)}`,
  )}.xml${sortQuery(sort)}`;
}

export function notificationsFeedUrl(feedToken?: string) {
  return feedToken
    ? `/feeds/notifications/${encodeURIComponent(feedToken)}.xml`
    : undefined;
}
