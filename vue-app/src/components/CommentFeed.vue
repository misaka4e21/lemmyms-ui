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
            :to="objectPath('person', item.creator)"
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
              <RouterLink :to="objectPath('person', item.creator)">{{
                personIdentity(item.creator)
              }}</RouterLink>
              ·
              <RouterLink :to="objectPath('community', item.community)">{{
                item.community.title
              }}</RouterLink>
              <time :datetime="item.comment.published_at">{{
                formatDateTime(item.comment.published_at)
              }}</time>
            </div>
          </div>
        </div>
      </template>
      <p
        v-if="item.comment.removed || item.comment.deleted"
        class="removed-comment"
      >
        {{ item.comment.removed ? t("removed") : t("deleted") }}
      </p>
      <var-button
        v-else-if="isBotCommentCollapsed(item)"
        type="default"
        text
        @click="revealBotComment(item.comment.id)"
      >
        {{ t("show_bot_comment", { defaultValue: "Show bot comment" }) }}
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
        <VoteCounts
          :upvotes="item.comment.upvotes"
          :downvotes="item.comment.downvotes"
          :show-upvotes="
            effectiveUserPreferences.show_upvotes &&
            voteEnabled(item.community, currentUser, 'comment', true)
          "
          :show-downvotes="
            shouldShowDownvotes(item.creator.id) &&
            voteEnabled(item.community, currentUser, 'comment', false)
          "
        />
      </template>
    </SpacedVarCard>
  </div>
  <SpacedVarCard v-else
    ><p>{{ props.emptyText }}</p></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { voteEnabled } from "../services/voting";
import { computed, ref } from "vue";
import type { CommentView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import MarkdownContent from "./MarkdownContent.vue";
import FeedItemActions from "./FeedItemActions.vue";
import VoteCounts from "./VoteCounts.vue";
import { useLocalization } from "../composables/useLocalization";
import { personIdentity } from "../services/person";
import {
  currentUser,
  effectiveUserPreferences,
  shouldShowDownvotes,
} from "../services/session";

const props = defineProps<{ comments: CommentView[]; emptyText: string }>();
const { formatDateTime, t } = useLocalization();
const visibleComments = computed(() =>
  props.comments.filter(
    item =>
      (effectiveUserPreferences.value.show_bot_accounts ||
        !item.creator.bot_account) &&
      !(
        item.comment.deleted &&
        item.comment.child_count === 0 &&
        item.creator.id !== currentUser.value?.local_user_view.person.id
      ),
  ),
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
.removed-comment {
  color: var(--color-on-surface-variant);
  font-style: italic;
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
