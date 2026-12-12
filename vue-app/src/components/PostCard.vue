<template>
  <SpacedVarCard class="post-card" :class="'post-card--' + mode" ripple>
    <template #title>
      <div class="post-heading">
        <RouterLink
          class="creator-avatar-link"
          :to="objectPath('person', item.creator)"
          :aria-label="personIdentity(item.creator)"
        >
          <UserAvatar
            :src="item.creator.avatar ?? undefined"
            :text="item.creator.name.slice(0, 1)"
            size="normal"
          />
        </RouterLink>
        <div class="post-heading-content">
          <RouterLink class="post-title" :to="postPath">{{
            item.post.name
          }}</RouterLink>
          <div class="post-meta">
            <span v-if="effectiveUserPreferences.show_scores"
              >{{ item.post.score }}
              {{ t("points", { defaultValue: "points" }) }}</span
            >
            <VoteCounts
              :upvotes="item.post.upvotes"
              :downvotes="item.post.downvotes"
              :show-upvotes="
                effectiveUserPreferences.show_upvotes &&
                voteEnabled(item.community, currentUser, 'post', true)
              "
              :show-downvotes="
                shouldShowDownvotes(item.creator.id) &&
                voteEnabled(item.community, currentUser, 'post', false)
              "
            />
            <RouterLink :to="objectPath('community', item.community)">{{
              item.community.title
            }}</RouterLink>
            <RouterLink :to="objectPath('person', item.creator)">{{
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
      <div v-if="sensitiveHidden" class="sensitive-notice" role="status">
        <span>{{
          t("show_nsfw", { defaultValue: "Content with warnings" })
        }}</span>
        <var-button type="default" text @click="$emit('reveal-sensitive')">
          {{ t("show", { defaultValue: "Show" }) }}
        </var-button>
      </div>
      <VarletImage
        v-if="
          item.post.thumbnail_url && mode !== 'small_card' && !sensitiveHidden
        "
        :src="item.post.thumbnail_url"
        :preview-src="item.post.url"
        :alt="item.post.name"
        :sensitive="item.post.nsfw || item.community.nsfw"
        loading="lazy"
      />
      <div
        v-if="item.post.body && mode !== 'small_card' && !sensitiveHidden"
        class="markdown post-body"
      >
        <MarkdownContent
          :source="item.post.body"
          :sensitive="item.post.nsfw || item.community.nsfw"
        />
      </div>
      <a
        v-if="item.post.url && !sensitiveHidden"
        :href="item.post.url"
        rel="noopener noreferrer nofollow"
        :target="
          effectiveUserPreferences.open_links_in_new_tab ? '_blank' : '_self'
        "
        >{{ item.post.url }}</a
      >
    </div>

    <template #extra>
      <div class="post-actions">
        <var-button
          type="primary"
          text
          :aria-label="t('comments')"
          @click="openPost"
        >
          <var-icon name="message-text-outline" aria-hidden="true" />
          {{ item.post.comments }}
        </var-button>
        <FeedItemActions :item="item" compact>
          <template #more>
            <var-button
              v-if="currentUser"
              type="default"
              text
              :disabled="pendingRead"
              :aria-label="t(read ? 'mark_as_unread' : 'mark_as_read')"
              @click="$emit('toggle-read')"
              >{{ t(read ? "mark_as_unread" : "mark_as_read") }}</var-button
            >
          </template>
        </FeedItemActions>
      </div>
    </template>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { PostView } from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import MarkdownContent from "./MarkdownContent.vue";
import FeedItemActions from "./FeedItemActions.vue";
import VarletImage from "./VarletImage.vue";
import VoteCounts from "./VoteCounts.vue";
import UserAvatar from "./UserAvatar.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { objectPath } from "../services/objectPath";
import { personIdentity } from "../services/person";
import { voteEnabled } from "../services/voting";
import {
  currentUser,
  effectiveUserPreferences,
  shouldShowDownvotes,
} from "../services/session";

const props = withDefaults(
  defineProps<{
    item: PostView;
    mode?: "list" | "card" | "small_card";
    read?: boolean;
    pendingRead?: boolean;
    sensitiveHidden?: boolean;
  }>(),
  {
    mode: "list",
    read: false,
    pendingRead: false,
    sensitiveHidden: false,
  },
);

defineEmits<{
  "toggle-read": [];
  "reveal-sensitive": [];
}>();

const { t, formatDateTime } = useLocalization();
const router = useRouter();
const postPath = computed(() => "/post/" + props.item.post.id);

function openPost() {
  void router.push(postPath.value);
}
</script>

<style scoped>
.post-card {
  --card-background: var(--surface-card);
  --card-padding: var(--space-5);
  --card-title-padding: 0;
  --card-title-margin: 0;
  --card-content-padding: 0;
  --card-content-margin: var(--space-3) 0 0;
  --card-extra-padding: 0;
  --card-extra-margin: var(--space-3) 0 0;
  --card-border-radius: var(--radius-md);
  border: 1px solid color-mix(in srgb, var(--divider) 60%, transparent);
  box-shadow: 0 4px 20px rgb(0 0 0 / 3%);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.post-card:hover {
  border-color: color-mix(in srgb, var(--color-primary) 30%, var(--divider));
  box-shadow: 0 8px 26px rgb(0 0 0 / 6%);
}

.post-heading {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.post-heading-content {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: var(--space-2);
}

.post-title {
  color: var(--text-primary);
  font-size: var(--font-size-item-title);
  font-weight: var(--weight-emphasis);
  line-height: var(--line-height-item-title);
  text-decoration: none;
  letter-spacing: -0.02em;
}

.post-title:hover {
  color: var(--color-primary);
}

.post-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.75rem;
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  line-height: var(--line-height-body-2);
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
  color: var(--color-primary);
}

.post-summary {
  display: grid;
  gap: var(--space-3);
  overflow-wrap: anywhere;
  color: var(--text-primary);
  line-height: var(--line-reading);
}

.post-summary :deep(.varlet-image-viewer) {
  display: block;
}

.post-summary :deep(.content-image) {
  width: 100%;
  max-height: 25rem;
  border-radius: var(--radius-sm);
  object-fit: cover;
}

.post-body :deep(p:first-child) {
  margin-top: 0;
}

.post-body :deep(p:last-child) {
  margin-bottom: 0;
}

.post-body {
  display: -webkit-box;
  max-height: calc(1.65em * 5);
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
}

.post-summary > a {
  overflow-wrap: anywhere;
  color: var(--color-primary);
}

.post-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1);
  padding-top: var(--space-2);
  border-top: 1px solid color-mix(in srgb, var(--divider) 55%, transparent);
}

.post-card--small_card :deep(.var-card__content) {
  display: none;
}

.sensitive-notice {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
</style>
