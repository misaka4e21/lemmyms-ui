<template>
  <section
    class="page-stack page-shell page-shell--wide"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="siteName"
      :title="t('home', { defaultValue: 'Home' })"
    >
      <template #actions>
        <LocalizedSelect
          class="view-select"
          :label="t('view', { defaultValue: 'View' })"
          :model-value="mode"
          :options="modeOptions"
          @update:model-value="setMode(String($event))"
        />
      </template>
    </PageHeader>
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
      <p v-if="donationError" class="error" role="alert">{{ donationError }}</p>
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
    <form @submit.prevent>
      <FilterPanel class="filter-panel--grid">
        <LocalizedSelect
          :label="t('listing_type', { defaultValue: 'Feed' })"
          :model-value="value('listingType', defaultListing)"
          :options="listingOptions"
          @update:model-value="setFilter('listingType', String($event))"
        />
        <LocalizedSelect
          :label="t('type', { defaultValue: 'Content' })"
          :model-value="value('postOrCommentType', 'post')"
          :options="contentOptions"
          @update:model-value="setFilter('postOrCommentType', String($event))"
        />
        <LocalizedSelect
          :label="t('sort')"
          :model-value="value('sort', defaultSort)"
          :options="sortOptions"
          @update:model-value="setFilter('sort', String($event))"
        />
        <TimeRangeFilter
          :model-value="value('time', defaultTime)"
          @update:model-value="setFilter('time', String($event))"
        />
        <div
          class="filter-toggles"
          :aria-label="t('filters', { defaultValue: 'Feed filters' })"
        >
          <label class="check-filter">
            <var-checkbox
              :model-value="value('showHidden', 'false') === 'true'"
              @update:model-value="
                setFilter('showHidden', $event ? 'true' : undefined)
              "
            />
            <span>{{ t("show_hidden", { defaultValue: "Show hidden" }) }}</span>
          </label>
          <label class="check-filter">
            <var-checkbox
              :model-value="value('showRead', defaultShowRead) !== 'false'"
              @update:model-value="
                setFilter('showRead', $event ? 'true' : 'false')
              "
            />
            <span>{{ t("show_read", { defaultValue: "Show read" }) }}</span>
          </label>
          <label class="check-filter">
            <var-checkbox
              :model-value="
                value('hidePostsWithMedia', defaultHideMedia) === 'true'
              "
              @update:model-value="
                setFilter('hidePostsWithMedia', $event ? 'true' : 'false')
              "
            />
            <span>{{
              t("hide_posts_with_media", {
                defaultValue: "Hide posts with media",
              })
            }}</span>
          </label>
        </div>
      </FilterPanel>
    </form>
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
        :empty-text="t('no_comments', { defaultValue: 'No comments found.' })"
      />
    </CursorPagination>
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

import CommentFeed from "../components/CommentFeed.vue";
import CursorPagination from "../components/CursorPagination.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import PostFeed from "../components/PostFeed.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import TimeRangeFilter from "../components/TimeRangeFilter.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { usePostListingMode } from "../composables/usePostListingMode";
import {
  donationReminderEligible,
  recordDonationReminderDismissal,
} from "../services/donation";
import { formatRelativeDate } from "../services/date";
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
const siteName = computed(
  () => data.value?.site.site_view.site.name ?? "Lemmy",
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
    `${data.value?.myUser?.local_user_view.local_user.default_post_time_range_seconds ?? 0}seconds`,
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
.filter-toggles {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
}
.view-select {
  min-width: 8rem;
}
.check-filter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  cursor: pointer;
}
</style>
