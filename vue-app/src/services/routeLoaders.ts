import type { RouteLocationNormalized } from "vue-router";
import type {
  GetFederatedInstancesKind,
  ListingType,
  MultiCommunityListingType,
  PostSortType,
  CommunitySortType,
  CommentSortType,
  SearchType,
  MultiCommunitySortType,
  LocalUserView,
} from "lemmy-js-client";

import { apiFetch, lemmyApi, requestError } from "./api";
import { loadCurrentUser, loadNavigationCurrentUser } from "./session";
import { loadSharedSite } from "./site";
import { durationSeconds } from "./timeRange";
import { listCommunityInvitations } from "./communityInvitations";

const commentTreeMaxDepth = 8;

async function dataOf<T>(
  request: Promise<{ state: string; data?: T; err?: Error }>,
): Promise<T> {
  const result = await request;
  if (result.state === "success" && result.data) return result.data;
  throw requestError(result);
}

async function requiredCurrentUser() {
  const myUser = await loadNavigationCurrentUser();
  if (!myUser) throw new Error("Authentication is required.");
  return myUser;
}

function queryString(
  route: RouteLocationNormalized,
  key: string,
  fallback: string,
) {
  const value = route.query[key];
  return typeof value === "string" && value ? value : fallback;
}

function cursor(route: RouteLocationNormalized) {
  return typeof route.query.cursor === "string"
    ? route.query.cursor
    : undefined;
}

function listing(route: RouteLocationNormalized): ListingType {
  return queryString(route, "listingType", "local") as ListingType;
}

function mixedCommentSort(value: string): CommentSortType {
  return ["hot", "top", "new", "old", "controversial"].includes(value)
    ? (value as CommentSortType)
    : "hot";
}

export async function loadHome(route: RouteLocationNormalized) {
  const [site, myUser] = await Promise.all([
    loadSharedSite(),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  const localSite = site.site_view.local_site;
  const localUser = myUser?.local_user_view.local_user;
  const selectedType = queryString(route, "postOrCommentType", "post");
  const pageCursor = cursor(route);
  const common = {
    type_: (typeof route.query.listingType === "string"
      ? route.query.listingType
      : (localUser?.default_listing_type ??
        localSite.default_post_listing_type)) as ListingType,
    page_cursor: pageCursor,
    limit: 20,
  };
  if (selectedType === "comment") {
    const comments = await dataOf(
      lemmyApi.getComments({
        ...common,
        sort: mixedCommentSort(
          queryString(
            route,
            "sort",
            localUser?.default_post_sort_type ??
              localSite.default_post_sort_type ??
              "new",
          ),
        ),
        time_range_seconds: durationSeconds(
          queryString(
            route,
            "time",
            `${localUser?.default_post_time_range_seconds ?? 0}seconds`,
          ),
        ),
        show_read:
          route.query.showRead === undefined
            ? (localUser?.show_read_posts ?? true)
            : route.query.showRead !== "false",
      } as Parameters<typeof lemmyApi.getComments>[0] & { show_read: boolean }),
    );
    return { site, myUser, comments, postOrCommentType: "comment" };
  }

  const posts = await dataOf(
    lemmyApi.getPosts({
      ...common,
      sort: queryString(
        route,
        "sort",
        localUser?.default_post_sort_type ??
          localSite.default_post_sort_type ??
          "new",
      ) as PostSortType,
      time_range_seconds: durationSeconds(
        queryString(
          route,
          "time",
          `${localUser?.default_post_time_range_seconds ?? 0}seconds`,
        ),
      ),
      show_hidden: route.query.showHidden === "true",
      show_read:
        route.query.showRead === undefined
          ? (localUser?.show_read_posts ?? true)
          : route.query.showRead !== "false",
      hide_posts_with_media:
        route.query.hidePostsWithMedia === undefined
          ? (localUser?.hide_posts_with_media ?? false)
          : route.query.hidePostsWithMedia === "true",
    }),
  );
  return { site, myUser, posts, postOrCommentType: "post" };
}

export async function loadCommunities(route: RouteLocationNormalized) {
  const [communities, site, myUser] = await Promise.all([
    dataOf(
      lemmyApi.listCommunities({
        type_: listing(route),
        sort: queryString(route, "sort", "active_monthly") as CommunitySortType,
        page_cursor: cursor(route),
        limit: 20,
      }),
    ),
    loadSharedSite(),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  return { communities, site, myUser };
}

export async function loadCommunity(route: RouteLocationNormalized) {
  const name = String(route.params.name ?? "");
  const [community, site, myUser] = await Promise.all([
    dataOf(lemmyApi.getCommunity({ name })),
    loadSharedSite().catch(() => undefined),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  const localUser = myUser?.local_user_view.local_user;
  const defaultSort =
    localUser?.default_post_sort_type ??
    site?.site_view.local_site.default_post_sort_type ??
    "new";
  const defaultTime = `${localUser?.default_post_time_range_seconds ?? 0}seconds`;
  const selectedType = queryString(route, "postOrCommentType", "post");
  if (selectedType === "comment") {
    const comments = await dataOf(
      lemmyApi.getComments({
        community_name: name,
        type_: "all",
        sort: mixedCommentSort(queryString(route, "sort", defaultSort)),
        time_range_seconds: durationSeconds(
          queryString(route, "time", defaultTime),
        ),
        page_cursor: cursor(route),
        limit: 20,
      }),
    );
    return { community, comments, site, myUser };
  }
  const posts = await dataOf(
    lemmyApi.getPosts({
      community_name: name,
      type_: "all",
      sort: queryString(route, "sort", defaultSort) as PostSortType,
      time_range_seconds: durationSeconds(
        queryString(route, "time", defaultTime),
      ),
      page_cursor: cursor(route),
      limit: 20,
      show_hidden: route.query.showHidden === "true",
      show_read:
        route.query.showRead === undefined
          ? (localUser?.show_read_posts ?? true)
          : route.query.showRead !== "false",
      hide_posts_with_media:
        route.query.hidePostsWithMedia === undefined
          ? (localUser?.hide_posts_with_media ?? false)
          : route.query.hidePostsWithMedia === "true",
      tag_id:
        typeof route.query.tagId === "string" &&
        /^[1-9]\d*$/.test(route.query.tagId)
          ? Number(route.query.tagId)
          : undefined,
    }),
  );
  return { community, posts, site, myUser };
}

export async function loadCommunitySettings(route: RouteLocationNormalized) {
  const [community, site] = await Promise.all([
    dataOf(lemmyApi.getCommunity({ name: String(route.params.name ?? "") })),
    loadSharedSite(),
  ]);
  let followers;
  let followersError = "";
  if (community.community_view.can_mod) {
    try {
      followers = await dataOf(
        lemmyApi.listPersons({
          community_id: community.community_view.community.id,
          page_cursor: cursor(route),
          limit: 20,
        }),
      );
    } catch (cause) {
      followersError =
        cause instanceof Error ? cause.message : "Unable to load followers.";
    }
  }
  return { community, site, followers, followersError };
}

export async function loadMultiCommunities(route: RouteLocationNormalized) {
  const [multiCommunities, myUser, site] = await Promise.all([
    dataOf(
      lemmyApi.listMultiCommunities({
        type_: queryString(
          route,
          "listingType",
          "local",
        ) as MultiCommunityListingType,
        sort: queryString(
          route,
          "sort",
          "subscribers",
        ) as MultiCommunitySortType,
        page_cursor: cursor(route),
        limit: 20,
      }),
    ),
    loadNavigationCurrentUser().catch(() => undefined),
    loadSharedSite(),
  ]);
  return { multiCommunities, myUser, site };
}

export async function loadMultiCommunity(route: RouteLocationNormalized) {
  const name = String(route.params.name ?? "");
  const [multiCommunity, site, myUser] = await Promise.all([
    dataOf(lemmyApi.getMultiCommunity({ name })),
    loadSharedSite().catch(() => undefined),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  const localUser = myUser?.local_user_view.local_user;
  const posts = await dataOf(
    lemmyApi.getPosts({
      multi_community_name: name,
      type_: "all",
      sort: queryString(
        route,
        "sort",
        localUser?.default_post_sort_type ??
          site?.site_view.local_site.default_post_sort_type ??
          "new",
      ) as PostSortType,
      time_range_seconds: durationSeconds(
        queryString(
          route,
          "time",
          `${localUser?.default_post_time_range_seconds ?? 0}seconds`,
        ),
      ),
      page_cursor: cursor(route),
      limit: 20,
      show_hidden: route.query.showHidden === "true",
    }),
  );
  return { multiCommunity, posts, myUser, site };
}

export async function loadMultiCommunitySettings(
  route: RouteLocationNormalized,
) {
  const [multiCommunity, myUser] = await Promise.all([
    dataOf(
      lemmyApi.getMultiCommunity({ name: String(route.params.name ?? "") }),
    ),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  return { multiCommunity, myUser };
}

export async function loadInstances(route: RouteLocationNormalized) {
  return dataOf(
    lemmyApi.getFederatedInstances({
      kind: queryString(route, "kind", "all") as GetFederatedInstancesKind,
      domain_filter: queryString(route, "domain_filter", ""),
      page_cursor: cursor(route),
      limit: 20,
    }),
  );
}

export async function loadPendingFollows(route: RouteLocationNormalized) {
  return dataOf(
    lemmyApi.listCommunityPendingFollows({
      unread_only: queryString(route, "viewState", "unread") === "unread",
      page_cursor: cursor(route),
      limit: 20,
    }),
  );
}

export async function loadCommunityInvitations() {
  const response = await listCommunityInvitations();
  const invitations = await Promise.all(
    response.invitations.map(async invitation => {
      const [community, issuer] = await Promise.all([
        dataOf(lemmyApi.getCommunity({ id: invitation.community_id }))
          .then(result => result.community_view.community)
          .catch(() => undefined),
        invitation.issuer_id
          ? dataOf(
              lemmyApi.getPersonDetails({ person_id: invitation.issuer_id }),
            )
              .then(result => result.person_view.person)
              .catch(() => undefined)
          : Promise.resolve(undefined),
      ]);
      return {
        ...invitation,
        communityName:
          community?.title || community?.name || `#${invitation.community_id}`,
        issuerName: issuer?.display_name || issuer?.name || undefined,
      };
    }),
  );
  return { invitations };
}

export async function loadReports(route: RouteLocationNormalized) {
  const [reports, myUser] = await Promise.all([
    dataOf(
      lemmyApi.listReports({
        unresolved_only: queryString(route, "unresolved", "true") === "true",
        type_: queryString(route, "type", "all") as
          "all" | "posts" | "comments" | "private_messages" | "communities",
        show_community_rule_violations:
          route.query.showCommunityRules === "true",
        page_cursor: cursor(route),
        limit: 20,
      }),
    ),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  return { ...reports, myUser };
}

export async function loadModlog(route: RouteLocationNormalized) {
  const numeric = (value: unknown) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : undefined;
  };
  const [modlog, myUser] = await Promise.all([
    dataOf(
      lemmyApi.getModlog({
        community_id:
          numeric(route.params.communityId) ?? numeric(route.query.communityId),
        mod_person_id: numeric(route.query.modId),
        other_person_id: numeric(route.query.userId),
        post_id: numeric(route.query.postId),
        comment_id: numeric(route.query.commentId),
        bulk_action_parent_id: numeric(route.query.bulkActionParentId),
        type_: queryString(route, "actionType", "all") as never,
        page_cursor: cursor(route),
        limit: 20,
        show_bulk: route.query.showBulk === "true",
      }),
    ),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  return { ...modlog, myUser };
}

export async function loadRegistrationApplications(
  route: RouteLocationNormalized,
) {
  const view = queryString(route, "view", "unread");
  const [applications, myUser] = await Promise.all([
    dataOf(
      lemmyApi.listRegistrationApplications({
        unread_only: view === "unread",
        page_cursor: cursor(route),
        limit: 20,
      }),
    ),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  return { ...applications, myUser, view };
}

export async function loadAdminSettings() {
  const [site, myUser, instances, emojis] = await Promise.all([
    loadSharedSite(),
    loadCurrentUser({ refresh: true }).catch(() => undefined),
    dataOf(lemmyApi.getFederatedInstances({ kind: "all", limit: 20 })).catch(
      () => undefined,
    ),
    dataOf(lemmyApi.listCustomEmojis({})).catch(() => undefined),
  ]);
  return { site, myUser, instances, emojis };
}

export async function loadAdminUser(route: RouteLocationNormalized) {
  const personId = Number(route.params.person_id);
  if (!Number.isFinite(personId)) throw new Error("Invalid account id.");

  const myUser = await loadCurrentUser({ refresh: true });
  if (!myUser?.local_user_view.local_user.admin) {
    return { myUser, user: undefined };
  }

  const user = await apiFetch<LocalUserView>(
    `/api/v4/admin/users/${encodeURIComponent(String(personId))}`,
  );
  return { myUser, user };
}

export async function loadSearch(route: RouteLocationNormalized) {
  const searchTerm = queryString(route, "q", "");
  const communityId = Number(route.query.communityId) || undefined;
  const creatorId = Number(route.query.creatorId) || undefined;
  const [response, selectedCommunity, selectedCreator] = await Promise.all([
    searchTerm
      ? dataOf(
          lemmyApi.search({
            search_term: searchTerm,
            type_: queryString(route, "type", "all") as SearchType,
            listing_type: queryString(
              route,
              "listingType",
              "all",
            ) as ListingType,
            title_only: route.query.titleOnly === "true",
            post_url_only: route.query.postUrlOnly === "true",
            community_id: communityId,
            creator_id: creatorId,
            page_cursor: cursor(route),
            limit: 20,
          }),
        )
      : Promise.resolve(undefined),
    communityId
      ? dataOf(lemmyApi.getCommunity({ id: communityId })).catch(
          () => undefined,
        )
      : Promise.resolve(undefined),
    creatorId
      ? dataOf(lemmyApi.getPersonDetails({ person_id: creatorId })).catch(
          () => undefined,
        )
      : Promise.resolve(undefined),
  ]);
  return { searchTerm, response, selectedCommunity, selectedCreator };
}

function routeId(value: unknown, kind: "post" | "comment") {
  if (value === undefined || value === "") return undefined;
  const id =
    typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id < 1)
    throw new Error(`Invalid ${kind} identifier.`);
  return id;
}

async function fetchPost(id?: number, commentId?: number) {
  const post = await dataOf(
    lemmyApi.getPost(
      commentId === undefined ? { id } : { id, comment_id: commentId },
    ),
  );
  if (!post.post_view?.post)
    throw new Error("The post response was incomplete.");
  return post;
}

export async function loadPostDiscussion(route: RouteLocationNormalized) {
  const postId = routeId(route.params.post_id, "post");
  const anchorId = route.hash?.match(/^#comment-(\d+)$/)?.[1];
  const commentId = routeId(route.params.comment_id || anchorId, "comment");
  if (postId === undefined && commentId === undefined)
    throw new Error("Missing post or comment identifier.");

  const [post, myUser, site, target] = await Promise.all([
    fetchPost(postId, postId === undefined ? commentId : undefined),
    loadNavigationCurrentUser().catch(() => undefined),
    loadSharedSite().catch(() => undefined),
    commentId === undefined
      ? undefined
      : dataOf(lemmyApi.getComment({ id: commentId })).then(
          response => ({ comment: response.comment_view }),
          (error: Error) => ({ error }),
        ),
  ]);
  const loadedPostId = post.post_view.post.id;
  const candidate = target && "comment" in target ? target.comment : undefined;
  const wrongPost = candidate && candidate.comment.post_id !== loadedPostId;
  const targetComment = wrongPost ? undefined : candidate;
  const targetError = wrongPost
    ? "This comment belongs to another post."
    : target && "error" in target
      ? target.error.message
      : undefined;

  const view = queryString(route, "view", "Tree");
  let commentsError = targetError;
  const comments = await dataOf(
    lemmyApi.getComments({
      post_id: loadedPostId,
      type_: "all",
      sort: queryString(route, "sort", "old") as CommentSortType,
      parent_id: targetComment ? commentId : undefined,
      max_depth:
        Number(route.query.maxDepth) ||
        (view === "Flat" || view === "flat" ? undefined : commentTreeMaxDepth),
      page_cursor: wrongPost || targetError ? undefined : cursor(route),
      limit: 50,
    }),
  ).catch((error: Error) => {
    commentsError = error.message || "Unable to load comments.";
    return { items: [] };
  });
  const contextComments = targetComment
    ? await Promise.all(
        (targetComment.comment.path ?? "")
          .split(".")
          .slice(1, -1)
          .map(id => Number(id))
          .filter(Number.isSafeInteger)
          .map(id =>
            dataOf(lemmyApi.getComment({ id }))
              .then(response => response.comment_view)
              .catch(() => undefined),
          ),
      )
    : [];
  const mergedComments = new Map(
    comments.items.map(item => [item.comment.id, item]),
  );
  for (const item of [...contextComments, targetComment])
    if (item) mergedComments.set(item.comment.id, item);
  const commentsWithTarget = {
    ...comments,
    items: [...mergedComments.values()],
  };
  return {
    post,
    comments: commentsWithTarget,
    myUser,
    site,
    focusCommentId: targetComment?.comment.id,
    commentsError,
  };
}

export async function loadPostEmbed(route: RouteLocationNormalized) {
  const postId = routeId(route.params.post_id, "post");
  if (postId === undefined) throw new Error("Invalid post identifier.");
  return fetchPost(postId);
}

export async function loadExternalInteraction(route: RouteLocationNormalized) {
  const uri = queryString(route, "uri", "");
  if (!uri) return { uri, resolved: undefined };
  const match = uri.match(/^https?:\/\/([^/]+)\/c\/([^/?#]+)/);
  const query = match ? `!${match[2]}@${match[1]}` : uri;
  const resolved = await dataOf(lemmyApi.resolveObject({ q: query }));
  return { uri, resolved };
}

export async function loadCommunityCreateOptions() {
  return loadSharedSite();
}

export async function loadPostCreateOptions(route: RouteLocationNormalized) {
  const crossPostId = Number(route.query.crossPostId);
  const [site, myUser, selectedCommunity, crossPost] = await Promise.all([
    loadSharedSite(),
    requiredCurrentUser(),
    route.query.communityId
      ? dataOf(lemmyApi.getCommunity({ id: Number(route.query.communityId) }))
      : Promise.resolve(undefined),
    Number.isSafeInteger(crossPostId) && crossPostId > 0
      ? dataOf(lemmyApi.getPost({ id: crossPostId }))
      : Promise.resolve(undefined),
  ]);
  return { site, myUser, selectedCommunity, crossPost };
}

export async function loadAuthSite() {
  return loadSharedSite();
}

export async function loadSiteInformation() {
  const [site, myUser] = await Promise.all([
    loadSharedSite(),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  return { site, myUser };
}

export async function loadLegalInformation() {
  return loadSharedSite();
}

export async function loadSetupOptions() {
  const site = await loadSharedSite();
  const myUser = await loadNavigationCurrentUser().catch(() => undefined);
  const captcha =
    !myUser && site.captcha_enabled
      ? await dataOf(lemmyApi.getCaptcha())
      : undefined;
  return { site, myUser, captcha };
}

export async function loadSignupOptions() {
  const site = await loadSharedSite();
  const captcha = site.captcha_enabled
    ? await dataOf(lemmyApi.getCaptcha())
    : undefined;
  return { site, captcha };
}

export async function loadProfile(route: RouteLocationNormalized) {
  const username = decodeURIComponent(String(route.params.username ?? ""));
  const [person, myUser] = await Promise.all([
    dataOf(lemmyApi.getPersonDetails({ username })),
    loadNavigationCurrentUser().catch(() => undefined),
  ]);
  const isMe =
    myUser?.local_user_view.person.id === person.person_view.person.id;
  const viewType = queryString(route, "viewType", "all");
  const requestedContentType = queryString(route, "contentType", "all");
  const contentType =
    requestedContentType === "uploads"
      ? isMe
        ? "uploads"
        : "all"
      : requestedContentType === "posts" || requestedContentType === "comments"
        ? requestedContentType
        : "all";
  const contentFilter: "all" | "posts" | "comments" | undefined =
    contentType === "uploads" ? undefined : contentType;
  const pageCursor = cursor(route);
  if (isMe && contentType === "uploads") {
    const uploads = await dataOf(
      lemmyApi.listMedia({ page_cursor: pageCursor, limit: 20 }),
    );
    return { person, myUser, isMe, viewType, contentType, uploads };
  }
  if (isMe && viewType === "saved") {
    const items = await dataOf(
      lemmyApi.listPersonSaved({
        type_: contentFilter,
        page_cursor: pageCursor,
        limit: 20,
      }),
    );
    return { person, myUser, isMe, viewType, contentType, items };
  }
  if (isMe && viewType === "liked") {
    const items = await dataOf(
      lemmyApi.listPersonLiked({
        type_: contentFilter,
        page_cursor: pageCursor,
        limit: 20,
      }),
    );
    return { person, myUser, isMe, viewType, contentType, items };
  }
  if (isMe && viewType === "read") {
    const items = await dataOf(
      lemmyApi.listPersonRead({ page_cursor: pageCursor, limit: 20 }),
    );
    return { person, myUser, isMe, viewType, contentType, items };
  }
  if (isMe && viewType === "hidden") {
    const items = await dataOf(
      lemmyApi.listPersonHidden({ page_cursor: pageCursor, limit: 20 }),
    );
    return { person, myUser, isMe, viewType, contentType, items };
  }
  const items = await dataOf(
    lemmyApi.listPersonContent({
      username,
      type_: contentFilter,
      page_cursor: pageCursor,
      limit: 20,
    }),
  );
  return { person, myUser, isMe, viewType: "all", contentType, items };
}

export async function loadAccountSettings() {
  const [myUser, site] = await Promise.all([
    requiredCurrentUser(),
    loadSharedSite(),
  ]);
  return { myUser, allLanguages: site.all_languages };
}

export async function loadNotifications(route: RouteLocationNormalized) {
  const [notifications, myUser, site] = await Promise.all([
    dataOf(
      lemmyApi.listNotifications({
        type_: queryString(route, "type", "all") as
          | "all"
          | "mention"
          | "reply"
          | "subscribed"
          | "private_message"
          | "mod_action",
        unread_only: route.query.unreadOnly === "true",
        page_cursor: cursor(route),
        limit: 20,
      }),
    ),
    requiredCurrentUser(),
    loadSharedSite().catch(() => undefined),
  ]);
  return { ...notifications, myUser, site };
}

export async function loadPrivateMessageRecipient(
  route: RouteLocationNormalized,
) {
  const personId = Number(route.params.recipient_id);
  if (!Number.isInteger(personId) || personId <= 0) {
    throw new Error("The recipient account is invalid.");
  }
  const [recipient, site] = await Promise.all([
    dataOf(lemmyApi.getPersonDetails({ person_id: personId })),
    loadSharedSite().catch(() => undefined),
  ]);
  return { ...recipient, site };
}
