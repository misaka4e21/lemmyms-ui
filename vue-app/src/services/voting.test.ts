import { describe, expect, it } from "vitest";
import type { Community, MyUserInfo } from "lemmy-js-client";
import { voteEnabled } from "./voting";

describe("community voting rules", () => {
  it("respects disabled and subscriber-only votes for posts and comments", () => {
    const community = {
      id: 8,
      post_upvotes: "disable",
      post_downvotes: "subscribed",
      comment_upvotes: "all",
      comment_downvotes: "disable",
    } as unknown as Community;
    const follower = { follows: [{ community: { id: 8 } }] } as MyUserInfo;
    expect(voteEnabled(community, follower, "post", true)).toBe(false);
    expect(voteEnabled(community, undefined, "post", false)).toBe(false);
    expect(voteEnabled(community, follower, "post", false)).toBe(true);
    expect(voteEnabled(community, follower, "comment", true)).toBe(true);
    expect(voteEnabled(community, follower, "comment", false)).toBe(false);
  });
});
