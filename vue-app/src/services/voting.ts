import type { Community, MyUserInfo } from "lemmy-js-client";

export function voteEnabled(
  community: Community,
  user: MyUserInfo | undefined,
  type: "post" | "comment",
  up: boolean,
) {
  const setting =
    type === "post"
      ? up
        ? community.post_upvotes
        : community.post_downvotes
      : up
        ? community.comment_upvotes
        : community.comment_downvotes;
  if (setting === "disable") return false;
  if (setting === "subscribed")
    return Boolean(
      user?.follows?.some(item => item.community.id === community.id),
    );
  return true;
}
