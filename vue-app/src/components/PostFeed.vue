<template>
  <div
    v-if="visiblePosts.length"
    class="post-feed"
    :class="`post-feed-${mode}`"
  >
    <SpacedVarCard
      v-for="item in visiblePosts"
      :key="item.post.id"
      class="post-card"
      ripple
    >
      <template #title>
        <div class="post-heading">
          <RouterLink
            class="creator-avatar-link"
            :to="`/u/${item.creator.name}`"
            :aria-label="personIdentity(item.creator)"
          >
            <UserAvatar
              :src="item.creator.avatar ?? undefined"
              :text="item.creator.name.slice(0, 1)"
              size="normal"
            />
          </RouterLink>
          <div class="post-heading-content">
            <RouterLink class="post-title" :to="`/post/${item.post.id}`">{{
              item.post.name
            }}</RouterLink>
            <div class="post-meta">
              <span v-if="effectiveUserPreferences.show_scores"
                >{{ item.post.score }}
                {{ t("points", { defaultValue: "points" }) }}</span
              >
              <span v-if="effectiveUserPreferences.show_upvotes"
                >{{ item.post.upvotes }}
                {{
                  t("number_of_upvotes", {
                    count: item.post.upvotes,
                    formattedCount: item.post.upvotes,
                    defaultValue: "upvotes",
                  })
                }}</span
              >
              <span v-if="shouldShowDownvotes(item.creator.id)"
                >{{ item.post.downvotes }}
                {{
                  t("number_of_downvotes", {
                    count: item.post.downvotes,
                    formattedCount: item.post.downvotes,
                    defaultValue: "downvotes",
                  })
                }}</span
              >
              <RouterLink :to="`/c/${item.community.name}`">{{
                item.community.title
              }}</RouterLink>
              <RouterLink :to="`/u/${item.creator.name}`">{{
                personIdentity(item.creator)
              }}</RouterLink>
              <time :datetime="item.post.published_at">{{
                formatDateTime(item.post.published_at)
              }}</time>
            </div>
          </div>
        </div>
      </template>
      <div class="post-summary">
        <div
          v-if="isSensitiveHidden(item)"
          class="sensitive-notice"
          role="status"
        >
          <span>{{
            t("show_nsfw", { defaultValue: "Sensitive content" })
          }}</span>
          <var-button
            type="default"
            text
            @click="revealSensitive(item.post.id)"
          >
            {{ t("show", { defaultValue: "Show" }) }}
          </var-button>
        </div>
        <VarletImage
          v-if="
            item.post.thumbnail_url &&
            mode !== 'small_card' &&
            !isSensitiveHidden(item)
          "
          :src="item.post.thumbnail_url"
          :preview-src="item.post.url"
          :alt="item.post.name"
          :sensitive="item.post.nsfw || item.community.nsfw"
          loading="lazy"
        />
        <div
          v-if="
            item.post.body && mode !== 'small_card' && !isSensitiveHidden(item)
          "
          class="markdown post-body"
        >
          <MarkdownContent
            :source="item.post.body"
            :sensitive="item.post.nsfw || item.community.nsfw"
          />
        </div>
        <a
          v-if="item.post.url && !isSensitiveHidden(item)"
          :href="item.post.url"
          rel="noopener noreferrer nofollow"
          :target="
            effectiveUserPreferences.open_links_in_new_tab ? '_blank' : '_self'
          "
          >{{ item.post.url }}</a
        >
      </div>
      <template #extra>
        <var-button
          type="primary"
          text
          @click="router.push(`/post/${item.post.id}`)"
          >{{ item.post.comments }} {{ t("comments") }}</var-button
        >
        <var-button
          v-if="currentUser"
          type="default"
          text
          :disabled="pendingPostIds.has(item.post.id) || bulkLoading"
          :aria-label="t(isRead(item) ? 'mark_as_unread' : 'mark_as_read')"
          @click="toggleRead(item)"
          >{{ t(isRead(item) ? "mark_as_unread" : "mark_as_read") }}</var-button
        >
        <FeedItemActions :item="item" />
      </template>
    </SpacedVarCard>
    <p v-if="readError" role="alert">{{ readError }}</p>
    <var-button
      v-if="currentUser && unreadPosts.length"
      type="default"
      :disabled="bulkLoading"
      @click="markPageRead"
      >{{
        t("mark_page_as_read", { defaultValue: "Mark page as read" })
      }}</var-button
    >
  </div>
  <SpacedVarCard v-else class="empty-card"
    ><p>{{ emptyText }}</p></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { PostView } from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import MarkdownContent from "./MarkdownContent.vue";
import FeedItemActions from "./FeedItemActions.vue";
import VarletImage from "./VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { personIdentity } from "../services/person";
import {
  effectiveUserPreferences,
  currentUser,
  shouldShowDownvotes,
} from "../services/session";
import { lemmyApi, requestError } from "../services/api";

const props = withDefaults(
  defineProps<{
    posts: PostView[];
    mode?: "list" | "card" | "small_card";
    emptyText?: string;
  }>(),
  { mode: "list", emptyText: "No posts found." },
);

const { formatDateTime, t } = useLocalization();
const router = useRouter();
const visiblePosts = computed(() =>
  effectiveUserPreferences.value.show_bot_accounts
    ? props.posts
    : props.posts.filter(item => !item.creator.bot_account),
);
const mode = computed(() => props.mode);
const emptyText = computed(() => props.emptyText);
const revealedSensitivePosts = ref(new Set<number>());
const readOverrides = ref<Record<number, boolean>>({});
const pendingPostIds = ref(new Set<number>());
const bulkLoading = ref(false);
const readError = ref("");
const unreadPosts = computed(() =>
  visiblePosts.value.filter(item => !isRead(item)),
);

function isRead(item: PostView) {
  return (
    readOverrides.value[item.post.id] ?? Boolean(item.post_actions?.read_at)
  );
}

async function toggleRead(item: PostView) {
  const id = item.post.id;
  const read = !isRead(item);
  pendingPostIds.value = new Set(pendingPostIds.value).add(id);
  readError.value = "";
  try {
    const result = await lemmyApi.markPostAsRead({ post_id: id, read });
    if (result.state !== "success") throw requestError(result);
    readOverrides.value = { ...readOverrides.value, [id]: read };
  } catch (cause) {
    readError.value =
      cause instanceof Error ? cause.message : "Unable to update read state.";
  } finally {
    const next = new Set(pendingPostIds.value);
    next.delete(id);
    pendingPostIds.value = next;
  }
}

async function markPageRead() {
  const postIds = unreadPosts.value.map(item => item.post.id);
  if (!postIds.length) return;
  bulkLoading.value = true;
  readError.value = "";
  try {
    const result = await lemmyApi.markManyPostsAsRead({
      post_ids: postIds,
      read: true,
    });
    if (result.state !== "success") throw requestError(result);
    readOverrides.value = {
      ...readOverrides.value,
      ...Object.fromEntries(postIds.map(id => [id, true])),
    };
  } catch (cause) {
    readError.value =
      cause instanceof Error ? cause.message : "Unable to mark posts as read.";
  } finally {
    bulkLoading.value = false;
  }
}

function isSensitiveHidden(item: PostView) {
  return (
    (item.post.nsfw || item.community.nsfw) &&
    !effectiveUserPreferences.value.show_nsfw &&
    !revealedSensitivePosts.value.has(item.post.id)
  );
}

function revealSensitive(postId: number) {
  revealedSensitivePosts.value = new Set(revealedSensitivePosts.value).add(
    postId,
  );
}
</script>

<style scoped>
.post-feed {
  display: grid;
  gap: 1rem;
}
.post-feed-card {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
}
.post-card {
  --card-background: var(--color-surface-container-highest);
  --card-padding: 1.25rem;
  --card-title-padding: 0;
  --card-title-margin: 0;
  --card-content-padding: 0;
  --card-content-margin: 1rem 0 0;
  --card-extra-padding: 0;
  --card-extra-margin: 1rem 0 0;
  --card-border-radius: 0.75rem;
}
.post-heading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.post-heading-content {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 0.5rem;
}
.post-title {
  color: var(--color-text);
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.4;
  text-decoration: none;
}
.post-title:hover {
  color: var(--color-primary, #6200ee);
}
.post-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.75rem;
  color: var(--color-on-surface-variant, #666);
  font-size: 0.875rem;
}
.creator-avatar-link {
  display: inline-flex;
  flex: 0 0 auto;
  text-decoration: none;
}
.post-meta :deep(a) {
  color: inherit;
  text-decoration: none;
}
.post-meta :deep(a:hover) {
  color: var(--color-primary, #6200ee);
}
.post-summary {
  display: grid;
  gap: 1rem;
  overflow-wrap: anywhere;
  color: var(--color-text);
  line-height: 1.65;
}
.post-summary img {
  max-width: min(100%, 32rem);
  max-height: 24rem;
  object-fit: contain;
}
.post-body :deep(p:first-child) {
  margin-top: 0;
}
.post-body :deep(p:last-child) {
  margin-bottom: 0;
}
.post-body {
  display: -webkit-box;
  max-height: calc(1.65em * 6);
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
}
.post-summary > a {
  overflow-wrap: anywhere;
  color: var(--color-primary, #6200ee);
}
.post-feed-small_card :deep(.var-card__content) {
  display: none;
}
.empty-card {
  --card-padding: 1rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.sensitive-notice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
