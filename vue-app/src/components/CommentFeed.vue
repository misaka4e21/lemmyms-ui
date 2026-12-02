<template>
  <div v-if="visibleComments.length" class="comment-feed">
    <SpacedVarCard
      v-for="item in visibleComments"
      :key="item.comment.id"
      class="comment-card"
    >
      <template #title>
        <div class="comment-heading">
          <RouterLink
            class="creator-avatar-link"
            :to="`/u/${item.creator.name}`"
            :aria-label="personIdentity(item.creator)"
          >
            <UserAvatar
              :src="item.creator.avatar ?? undefined"
              :text="item.creator.name.slice(0, 1)"
              size="small"
            />
          </RouterLink>
          <div class="comment-heading-content">
            <RouterLink
              class="comment-post-title"
              :to="`/comment/${item.comment.id}`"
              >{{ item.post.name }}</RouterLink
            >
            <div class="comment-meta">
              <RouterLink :to="`/u/${item.creator.name}`">{{
                personIdentity(item.creator)
              }}</RouterLink>
              ·
              <RouterLink :to="`/c/${item.community.name}`">{{
                item.community.title
              }}</RouterLink>
              <time :datetime="item.comment.published_at">{{
                formatDateTime(item.comment.published_at)
              }}</time>
            </div>
          </div>
        </div>
      </template>
      <var-button
        v-if="isBotCommentCollapsed(item)"
        type="default"
        text
        @click="revealBotComment(item.comment.id)"
      >
        {{ t("show", { defaultValue: "Show bot comment" }) }}
      </var-button>
      <MarkdownContent
        v-else
        class="markdown comment-content"
        :source="item.comment.content"
      />
      <FeedItemActions :item="item" />
      <template #extra>
        <RouterLink :to="`/post/${item.post.id}/${item.comment.id}`">{{
          t("view_discussion", { defaultValue: "View discussion" })
        }}</RouterLink>
        <span v-if="effectiveUserPreferences.show_scores">
          · {{ item.comment.score }}
          {{ t("points", { defaultValue: "points" }) }}</span
        >
        <span v-if="effectiveUserPreferences.show_upvotes">
          · {{ item.comment.upvotes }}
          {{
            t("number_of_upvotes", {
              count: item.comment.upvotes,
              formattedCount: item.comment.upvotes,
              defaultValue: "upvotes",
            })
          }}
        </span>
        <span v-if="shouldShowDownvotes(item.creator.id)">
          · {{ item.comment.downvotes }}
          {{
            t("number_of_downvotes", {
              count: item.comment.downvotes,
              formattedCount: item.comment.downvotes,
              defaultValue: "downvotes",
            })
          }}
        </span>
      </template>
    </SpacedVarCard>
  </div>
  <SpacedVarCard v-else
    ><p>{{ props.emptyText }}</p></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { CommentView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import MarkdownContent from "./MarkdownContent.vue";
import FeedItemActions from "./FeedItemActions.vue";
import { useLocalization } from "../composables/useLocalization";
import { personIdentity } from "../services/person";
import {
  effectiveUserPreferences,
  shouldShowDownvotes,
} from "../services/session";

const props = defineProps<{ comments: CommentView[]; emptyText: string }>();
const { formatDateTime, t } = useLocalization();
const visibleComments = computed(() =>
  effectiveUserPreferences.value.show_bot_accounts
    ? props.comments
    : props.comments.filter(item => !item.creator.bot_account),
);
const expandedBotComments = ref(new Set<number>());
function isBotCommentCollapsed(item: CommentView) {
  return (
    item.creator.bot_account &&
    effectiveUserPreferences.value.collapse_bot_comments &&
    !expandedBotComments.value.has(item.comment.id)
  );
}
function revealBotComment(commentId: number) {
  expandedBotComments.value = new Set(expandedBotComments.value).add(commentId);
}
</script>

<style scoped>
.comment-feed {
  display: grid;
  gap: 1rem;
}
.comment-content {
  overflow-wrap: anywhere;
}
.comment-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-on-surface-variant);
  font-size: 0.875rem;
}
.comment-heading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.comment-heading-content {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 0.25rem;
}
.comment-post-title {
  color: var(--color-text);
  font-weight: 600;
  text-decoration: none;
}
.creator-avatar-link {
  display: inline-flex;
  flex: 0 0 auto;
  text-decoration: none;
}
</style>
