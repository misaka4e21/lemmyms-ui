<template>
  <section class="page-shell" aria-labelledby="page-title">
    <SocialLayout width="feed">
      <div class="page-stack feed-stack">
        <div class="feed-welcome">
          <PageHeader
            class="feed-header"
            :eyebrow="siteName"
            :title="t('home', { defaultValue: 'Home' })"
          >
            <template v-if="rssUrl" #actions>
              <a class="rss-link" :href="rssUrl" title="RSS" rel="alternate"
                >RSS</a
              >
            </template>
          </PageHeader>
          <MarkdownContent
            v-if="data?.site.tagline?.content"
            class="feed-welcome__tagline"
            :source="data.site.tagline.content"
          />
        </div>
        <SpacedVarCard v-if="data?.myUser?.local_user_view.banned" role="alert">
          <template #title>{{ banTitle }}</template>
          <p>{{ t("banned_dialog_body") }}</p>
        </SpacedVarCard>
        <FeedToolbar
          :listing-type="value('listingType', defaultListing)"
          :content-type="value('postOrCommentType', 'post')"
          :sort="value('sort', defaultSort)"
          :view="mode"
          :time="value('time', defaultTime)"
          :show-hidden="value('showHidden', 'false') === 'true'"
          :show-read="value('showRead', defaultShowRead) !== 'false'"
          :hide-media="value('hidePostsWithMedia', defaultHideMedia) === 'true'"
          :listing-options="listingOptions"
          :content-options="contentOptions"
          :sort-options="sortOptions"
          :view-options="modeOptions"
          @update:listingType="setFilter('listingType', $event)"
          @update:contentType="setFilter('postOrCommentType', $event)"
          @update:sort="setFilter('sort', $event)"
          @update:view="setMode"
          @update:time="setFilter('time', $event)"
          @update:showHidden="
            setFilter('showHidden', $event ? 'true' : undefined)
          "
          @update:showRead="setFilter('showRead', $event ? 'true' : 'false')"
          @update:hideMedia="
            setFilter('hidePostsWithMedia', $event ? 'true' : 'false')
          "
        />
        <CursorPagination
          :previous="page?.prev_page"
          :next="page?.next_page"
          :loading="navigationPending"
          :error="cursorError"
          @change="updateCursor"
          @retry="retryCursor"
        >
          <PostFeed
            v-if="isPostFeed"
            :posts="posts"
            :mode="mode"
            :empty-text="t('no_posts', { defaultValue: 'No posts found.' })"
          />
          <CommentFeed
            v-else
            :comments="comments"
            :empty-text="
              t('no_comments', { defaultValue: 'No comments found.' })
            "
          />
        </CursorPagination>
      </div>

      <template #rail>
        <ContextRail :label="t('about', { defaultValue: 'About' })">
          <SpacedVarCard v-if="site">
            <template #title>{{ site.name }}</template>
            <p v-if="site.summary">{{ site.summary }}</p>
            <MarkdownContent v-if="site.sidebar" :source="site.sidebar" />
            <RouterLink class="rail-link" to="/site">{{
              t("site_information", { defaultValue: "Site information" })
            }}</RouterLink>
          </SpacedVarCard>
          <SpacedVarCard v-if="followedCommunities.length">
            <template #title>{{ t("subscribed") }}</template>
            <ul class="rail-link-list">
              <li v-for="item in followedCommunities" :key="item.community.id">
                <RouterLink :to="objectPath('community', item.community)">{{
                  item.community.title || item.community.name
                }}</RouterLink>
              </li>
            </ul>
          </SpacedVarCard>
          <SpacedVarCard>
            <template #title>{{
              t("feeds", { defaultValue: "Explore" })
            }}</template>
            <ul class="rail-link-list">
              <li>
                <RouterLink to="/communities">{{
                  t("communities")
                }}</RouterLink>
              </li>
              <li>
                <RouterLink to="/instances">{{ t("instances") }}</RouterLink>
              </li>
              <li>
                <RouterLink to="/search">{{ t("search") }}</RouterLink>
              </li>
            </ul>
          </SpacedVarCard>
        </ContextRail>
      </template>
    </SocialLayout>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type {
  CommentView,
  GetSiteResponse,
  MyUserInfo,
  PagedResponse,
  PostView,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";

import CommentFeed from "../components/CommentFeed.vue";
import CursorPagination from "../components/CursorPagination.vue";
import ContextRail from "../components/layout/ContextRail.vue";
import FeedToolbar from "../components/layout/FeedToolbar.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import SocialLayout from "../components/layout/SocialLayout.vue";
import PostFeed from "../components/PostFeed.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";
import { usePostListingMode } from "../composables/usePostListingMode";
import { formatRelativeDate } from "../services/date";
import { homeFeedUrl } from "../services/feeds";
import { objectPath } from "../services/objectPath";

type HomeData = {
  site: GetSiteResponse;
  myUser?: MyUserInfo;
  posts?: PagedResponse<PostView>;
  comments?: PagedResponse<CommentView>;
  postOrCommentType: string;
};
const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<HomeData>();
const { t } = useLocalization();
const { mode, setMode: setListingMode } = usePostListingMode();
const page = computed(() => data.value?.posts ?? data.value?.comments);
const posts = computed(() => data.value?.posts?.items ?? []);
const comments = computed(() => data.value?.comments?.items ?? []);
const isPostFeed = computed(() => route.query.postOrCommentType !== "comment");
const site = computed(() => data.value?.site.site_view.site);
const siteName = computed(() => site.value?.name ?? "Lemmy");
const followedCommunities = computed(() =>
  (data.value?.myUser?.follows ?? []).slice(0, 6),
);
const banTitle = computed(() => {
  const expires = data.value?.myUser?.local_user_view.ban_expires_at;
  return expires
    ? t("banned_dialog_title_temporary", {
        expires: formatRelativeDate(expires),
      })
    : t("banned_dialog_title_permanent");
});
const defaultListing = computed(
  () =>
    data.value?.myUser?.local_user_view.local_user.default_listing_type ??
    data.value?.site.site_view.local_site.default_post_listing_type ??
    "local",
);
const defaultSort = computed(
  () =>
    data.value?.myUser?.local_user_view.local_user.default_post_sort_type ??
    data.value?.site.site_view.local_site.default_post_sort_type ??
    "new",
);
const defaultShowRead = computed(() =>
  (data.value?.myUser?.local_user_view.local_user.show_read_posts ?? true)
    ? "true"
    : "false",
);
const defaultHideMedia = computed(() =>
  (data.value?.myUser?.local_user_view.local_user.hide_posts_with_media ??
  false)
    ? "true"
    : "false",
);
const defaultTime = computed(
  () =>
    String(
      data.value?.myUser?.local_user_view.local_user
        .default_post_time_range_seconds ?? 0,
    ) + "seconds",
);
const sorts = [
  "active",
  "hot",
  "new",
  "old",
  "top",
  "most_comments",
  "new_comments",
  "controversial",
  "scaled",
];
const options = (values: string[]) =>
  values.map(item => ({ value: item, label: t(item, { defaultValue: item }) }));
const modeOptions = options(["list", "card", "small_card"]);
const listingOptions = computed(() => {
  const values = ["local", "all", "subscribed"];
  if (data.value?.site.site_view.local_site.suggested_multi_community_id) {
    values.push("suggested");
  }
  if ((data.value?.myUser?.moderates?.length ?? 0) > 0) {
    values.push("moderator_view");
  }
  return options(values);
});
const contentOptions = options(["post", "comment"]);
const sortOptions = options(sorts);
const rssUrl = computed(() =>
  homeFeedUrl(
    value("listingType", defaultListing.value),
    value("sort", defaultSort.value),
    data.value?.myUser?.my_feed_token,
  ),
);

function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function setFilter(key: string, value?: string) {
  void updateQuery({ [key]: value });
}
function setMode(nextMode: string) {
  setListingMode(nextMode);
}
</script>

<style scoped>
.feed-stack {
  gap: var(--space-4);
}
.feed-welcome {
  position: relative;
  overflow: hidden;
  padding: clamp(1.5rem, 4vw, 2.5rem);
  border-radius: var(--radius-sm);
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--color-primary) 12%, var(--surface-card)),
    var(--surface-card) 75%
  );
}
.feed-welcome::after {
  content: "";
  position: absolute;
  width: 14rem;
  height: 14rem;
  inset: -8rem -3rem auto auto;
  border: 2rem solid color-mix(in srgb, var(--color-primary) 7%, transparent);
  border-radius: 50%;
  pointer-events: none;
}
.feed-header {
  position: relative;
  z-index: 1;
}
.feed-header :deep(.page-header__eyebrow) {
  color: var(--color-primary);
  font-weight: 700;
}
.feed-header :deep(.page-header__title) {
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.15;
}
.rss-link {
  display: inline-flex;
  min-height: 2.25rem;
  align-items: center;
  padding-inline: var(--space-3);
  border: 1px solid var(--divider);
  border-radius: var(--radius-pill);
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  font-weight: var(--weight-emphasis);
  text-decoration: none;
}
.rss-link:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}
.feed-welcome__tagline {
  position: relative;
  z-index: 1;
  max-width: 55ch;
  margin-top: var(--space-3);
  color: var(--text-secondary);
}
.feed-welcome__tagline :deep(p) {
  margin: 0;
}
.rail-link {
  display: inline-block;
  margin-top: var(--space-2);
}
.rail-link-list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.rail-link-list a {
  display: block;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  text-decoration: none;
  overflow-wrap: anywhere;
}
.rail-link-list a:hover {
  background: var(--surface-hover);
  color: var(--color-primary);
}
</style>
