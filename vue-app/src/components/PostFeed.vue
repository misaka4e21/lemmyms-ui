<template>
  <div v-if="posts.length" class="post-feed" :class="`post-feed-${mode}`">
    <SpacedVarCard
      v-for="item in posts"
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
              <span
                >{{ item.post.score }}
                {{ t("points", { defaultValue: "points" }) }}</span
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
        <VarletImage
          v-if="item.post.thumbnail_url && mode !== 'small_card'"
          :src="item.post.thumbnail_url"
          :preview-src="item.post.url"
          :alt="item.post.name"
          loading="lazy"
        />
        <div
          v-if="item.post.body && mode !== 'small_card'"
          class="markdown post-body"
          ><MarkdownContent :source="item.post.body"
        /></div>
        <a
          v-if="item.post.url"
          :href="item.post.url"
          rel="noopener noreferrer nofollow"
          target="_blank"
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
      </template>
    </SpacedVarCard>
  </div>
  <SpacedVarCard v-else class="empty-card"
    ><p>{{ emptyText }}</p></SpacedVarCard
  >
</template>

<script setup lang="ts">
import type { PostView } from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import MarkdownContent from "./MarkdownContent.vue";
import VarletImage from "./VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { personIdentity } from "../services/person";

withDefaults(
  defineProps<{
    posts: PostView[];
    mode?: "list" | "card" | "small_card";
    emptyText?: string;
  }>(),
  { mode: "list", emptyText: "No posts found." },
);

const { formatDateTime, t } = useLocalization();
const router = useRouter();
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
</style>
