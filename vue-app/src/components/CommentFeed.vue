<template>
  <div v-if="comments.length" class="comment-feed">
    <SpacedVarCard
      v-for="item in comments"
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
      <MarkdownContent
        class="markdown comment-content"
        :source="item.comment.content"
      />
      <template #extra
        ><RouterLink :to="`/post/${item.post.id}/${item.comment.id}`">{{
          t("view_discussion", { defaultValue: "View discussion" })
        }}</RouterLink
        ><span>
          · {{ item.comment.score }}
          {{ t("points", { defaultValue: "points" }) }}</span
        ></template
      >
    </SpacedVarCard>
  </div>
  <SpacedVarCard v-else
    ><p>{{ emptyText }}</p></SpacedVarCard
  >
</template>

<script setup lang="ts">
import type { CommentView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import MarkdownContent from "./MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { personIdentity } from "../services/person";

defineProps<{ comments: CommentView[]; emptyText: string }>();
const { formatDateTime, t } = useLocalization();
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
