<template>
  <main v-if="postView" class="embed-page" @click="openLinksInNewTab">
    <SpacedVarCard class="embed-card" role="article">
      <header class="byline">
        <a :href="safeExternalUrl(postView.community.ap_id)">{{
          postView.community.name
        }}</a>
        <span>{{ t("by", { defaultValue: "by" }) }}</span>
        <a :href="safeExternalUrl(postView.creator.ap_id)">{{
          postView.creator.name
        }}</a>
        <span v-if="postView.post.nsfw" class="nsfw">{{
          t("nsfw", { defaultValue: "Content warning" })
        }}</span>
      </header>
      <h1>
        <a :href="safeExternalUrl(postView.post.ap_id)">{{
          postView.post.name
        }}</a>
      </h1>
      <VarletImage
        v-if="postView.post.thumbnail_url"
        class="thumbnail"
        :src="postView.post.thumbnail_url"
        :preview-src="safeExternalUrl(postView.post.url)"
        :alt="postView.post.alt_text || ''"
        loading="lazy"
      />
      <div
        v-if="postView.post.body"
        class="markdown"
        v-html="renderMarkdownWithoutImages(postView.post.body)"
      />
      <a
        v-if="safeExternalUrl(postView.post.url)"
        class="post-url"
        :href="safeExternalUrl(postView.post.url)"
        >{{ postView.post.url }}</a
      >
      <footer>
        <span aria-label="Score">▲ {{ postView.post.score }}</span>
        <span aria-label="Comments">● {{ postView.post.comments }}</span>
        <time :datetime="postView.post.published_at">{{
          formatDateTime(postView.post.published_at)
        }}</time>
        <a :href="safeExternalUrl(postView.post.ap_id)" class="view-link">
          {{ viewOnLabel }}
        </a>
      </footer>
    </SpacedVarCard>
  </main>
  <main v-else-if="loadError" class="embed-error" role="alert">
    {{ loadError }}
  </main>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { GetPostResponse } from "lemmy-js-client";
import VarletImage from "../components/VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { currentRouteState } from "../router";
import { renderMarkdownWithoutImages } from "../services/markdown";
import { safeExternalUrl } from "../services/url";

const { route, data } = useRouteData<GetPostResponse>();
const loadError = computed(() =>
  currentRouteState.value?.fullPath === route.fullPath
    ? currentRouteState.value.loadError
    : undefined,
);
const { formatDateTime, t } = useLocalization();
const postView = computed(() => data.value?.post_view);
const instanceName = computed(() => {
  try {
    return new URL(postView.value?.post.ap_id ?? window.location.origin).host;
  } catch {
    return window.location.host;
  }
});
const viewOnLabel = computed(() =>
  t("view_on", { defaultValue: "View on", instance: instanceName.value }),
);
function openLinksInNewTab(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest("a");
  if (!link) return;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
}
</script>

<style scoped>
.embed-page {
  min-height: 100vh;
  padding: 0.75rem;
  box-sizing: border-box;
  background: var(--surface-page);
  color: var(--text-primary);
  font-family: var(--ui-font-family);
  font-size: 0.875rem;
  line-height: 1.5;
}
.embed-card {
  max-width: 40rem;
  margin: 0 auto;
  border: 1px solid var(--divider);
  overflow-wrap: anywhere;
  --card-background: var(--surface-card);
  --card-padding: var(--space-4);
  --card-border-radius: var(--radius-sm);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.byline,
footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  color: var(--text-secondary);
  font-size: 0.82rem;
}
.byline a {
  color: var(--color-primary);
  text-decoration: none;
}
h1 {
  font-size: var(--font-size-item-title);
  line-height: var(--line-height-item-title);
}
h1 a {
  color: inherit;
  text-decoration: none;
}
.nsfw {
  padding: 0.1rem 0.4rem;
  border-radius: var(--radius-sm);
  background: var(--status-danger-surface);
  color: var(--status-on-danger-surface);
}
.thumbnail {
  display: block;
  max-width: 100%;
  max-height: 24rem;
  margin: 0.75rem 0;
  border-radius: var(--radius-sm);
  object-fit: contain;
}
.thumbnail :deep(.content-image) {
  max-width: 100%;
  border-radius: var(--radius-sm);
  object-fit: contain;
}
.markdown {
  max-height: 18rem;
  overflow: hidden;
}
.post-url {
  display: block;
  margin: 0.75rem 0;
  color: var(--color-primary);
  overflow-wrap: anywhere;
}
footer {
  margin-top: 0.75rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--divider);
}
.view-link {
  margin-left: auto;
  color: var(--color-success);
  text-decoration: none;
}
.embed-error {
  padding: 1rem;
  color: var(--color-danger);
  font-family: var(--ui-font-family);
  font-size: 0.875rem;
  line-height: 1.5;
}
</style>
