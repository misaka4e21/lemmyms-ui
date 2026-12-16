<template>
  <div
    v-if="visiblePosts.length"
    class="post-feed"
    :class="'post-feed-' + mode"
  >
    <PostCard
      v-for="item in visiblePosts"
      :key="item.post.id"
      :item="item"
      :mode="mode"
      :read="isRead(item)"
      :pending-read="pendingPostIds.has(item.post.id)"
      :sensitive-hidden="isSensitiveHidden(item)"
      @toggle-read="toggleRead(item)"
      @reveal-sensitive="revealSensitive(item.post.id)"
    />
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
import { useRouter } from "vue-router";
import PostCard from "./PostCard.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { reloadCurrentRoute } from "../router";
import { currentUser, effectiveUserPreferences } from "../services/session";
import { lemmyApi, requestError } from "../services/api";

const props = withDefaults(
  defineProps<{
    posts: PostView[];
    mode?: "list" | "card" | "small_card";
    emptyText?: string;
  }>(),
  { mode: "list", emptyText: "No posts found." },
);

const { t } = useLocalization();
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
    void reloadCurrentRoute(router);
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
    void reloadCurrentRoute(router);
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
  gap: var(--space-3);
}
.post-feed-card {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
}
.empty-card {
  --card-padding: var(--space-4);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
</style>
