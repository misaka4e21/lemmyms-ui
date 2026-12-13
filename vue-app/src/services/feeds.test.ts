import { describe, expect, it } from "vitest";
import {
  communityFeedUrl,
  homeFeedUrl,
  multiCommunityFeedUrl,
  notificationsFeedUrl,
} from "./feeds";

describe("feed URLs", () => {
  it("builds home feed URLs for the selected listing type", () => {
    expect(homeFeedUrl("local", "new")).toBe("/feeds/local.xml?sort=new");
    expect(homeFeedUrl("all", "top")).toBe("/feeds/all.xml?sort=top");
    expect(homeFeedUrl("subscribed", "new", "secret")).toBe(
      "/feeds/front/secret.xml?sort=new",
    );
    expect(homeFeedUrl("subscribed", "new")).toBeUndefined();
    expect(homeFeedUrl("suggested", "new")).toBeUndefined();
  });

  it("keeps the remote actor host in community and multi-community feeds", () => {
    expect(communityFeedUrl({ name: "news", local: true }, "hot")).toBe(
      "/feeds/c/news.xml?sort=hot",
    );
    expect(
      communityFeedUrl(
        { name: "news", local: false, ap_id: "https://remote.test/c/news" },
        "new",
      ),
    ).toBe("/feeds/c/news%40remote.test.xml?sort=new");
    expect(
      multiCommunityFeedUrl({
        name: "topics",
        local: false,
        ap_id: "https://remote.test/m/topics",
      }),
    ).toBe("/feeds/m/topics%40remote.test.xml");
  });

  it("uses the feed token for notifications", () => {
    expect(notificationsFeedUrl("token")).toBe(
      "/feeds/notifications/token.xml",
    );
    expect(notificationsFeedUrl()).toBeUndefined();
  });
});
