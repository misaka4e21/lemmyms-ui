<template>
  <section class="page-shell" aria-labelledby="page-title">
    <SocialLayout width="feed">
      <div class="page-stack feed-stack">
        <PageHeader
          class="feed-header"
          :eyebrow="siteName"
          :title="t('home', { defaultValue: 'Home' })"
        />
        <SpacedVarCard
          v-if="showDonationReminder"
          class="donation-reminder"
          role="status"
        >
          <template #title>{{
            t("donation_dialog_title", { defaultValue: "Support Lemmy" })
          }}</template>
          <MarkdownContent
            :source="
              t('donation_dialog_message', {
                defaultValue:
                  'If you enjoy Lemmy, consider supporting its development.',
              })
            "
          />
          <p v-if="donationError" class="error" role="alert">
            {{ donationError }}
          </p>
          <div class="donation-actions">
            <var-button type="primary" @click="donate">{{
              t("donation_dialog_button_donate", { defaultValue: "Donate" })
            }}</var-button>
            <var-button type="default" @click="dismissDonation">{{
              t("donation_dialog_button_hide", { defaultValue: "Dismiss" })
            }}</var-button>
          </div>
        </SpacedVarCard>
        <SpacedVarCard v-if="data?.myUser?.local_user_view.banned" role="alert">
          <template #title>{{ banTitle }}</template>
          <p>{{ t("banned_dialog_body") }}</p>
        </SpacedVarCard>
        <MarkdownContent
          v-if="data?.site.tagline?.content"
          :source="data.site.tagline.content"
        />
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
          @change="updateCursor"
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
import { computed, ref } from "vue";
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
import { usePostListingMode } from "../composables/usePostListingMode";
import {
  donationReminderEligible,
  recordDonationReminderDismissal,
} from "../services/donation";
import { formatRelativeDate } from "../services/date";
import { objectPath } from "../services/objectPath";
const donateLemmyUrl = "https://join-lemmy.org/donate";

type HomeData = {
  site: GetSiteResponse;
  myUser?: MyUserInfo;
  posts?: PagedResponse<PostView>;
  comments?: PagedResponse<CommentView>;
  postOrCommentType: string;
};
const { route, data, updateQuery, updateCursor } = useRouteData<HomeData>();
const { t } = useLocalization();
const { mode, setMode: setListingMode } = usePostListingMode();
const donationDismissed = ref(false);
const donationError = ref("");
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
const showDonationReminder = computed(() => {
  const user = data.value?.myUser?.local_user_view.local_user;
  if (!user || donationDismissed.value) return false;
  return donationReminderEligible(user.last_donation_notification_at);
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
const listingOptions = options(["local", "all", "subscribed"]);
const contentOptions = options(["post", "comment"]);
const sortOptions = options(sorts);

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
async function dismissDonation() {
  donationError.value = "";
  try {
    await recordDonationReminderDismissal();
    donationDismissed.value = true;
  } catch (cause) {
    donationError.value =
      cause instanceof Error
        ? cause.message
        : "Unable to save reminder dismissal.";
  }
}
function donate() {
  window.open(donateLemmyUrl, "_blank", "noopener,noreferrer");
  void dismissDonation();
}
</script>

<style scoped>
.feed-stack {
  gap: var(--space-4);
}
.feed-header {
  padding-block: var(--space-2);
}
.rail-link {
  display: inline-block;
  margin-top: var(--space-2);
}
.rail-link-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding-inline-start: 1.25rem;
}
.rail-link-list a {
  overflow-wrap: anywhere;
}
</style>
