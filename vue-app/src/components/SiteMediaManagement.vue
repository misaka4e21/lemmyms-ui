<template>
  <SpacedVarCard class="settings-card">
    <template #title>{{ t("uploads", { defaultValue: "Uploaded media" }) }}</template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="loading" role="status">
      {{ t("loading", { defaultValue: "Loading media…" }) }}
    </p>
    <p v-else-if="!page?.items.length" class="hint">
      {{ t("no_media", { defaultValue: "No uploaded media." }) }}
    </p>
    <div v-else class="media-list">
      <article v-for="item in page.items" :key="item.local_image.pictrs_alias" class="media-row">
        <div class="media-preview">
          <VarletImage
            :src="`/api/v4/image/${item.local_image.pictrs_alias}`"
            :alt="item.local_image.pictrs_alias"
            loading="lazy"
          />
        </div>
        <div class="media-meta">
          <RouterLink
            v-if="item.post"
            :to="`/post/${item.post.id}`"
          >
            {{ item.post.name }}
          </RouterLink>
          <span>{{ item.local_image.pictrs_alias }}</span>
          <span>{{ item.person.name }}</span>
          <time :datetime="item.local_image.published_at">
            {{ formatDateTime(item.local_image.published_at) }}
          </time>
        </div>
        <var-button
          type="danger"
          :disabled="pendingAlias !== undefined"
          @click="removeMedia(item)"
        >
          {{ t("delete", { defaultValue: "Delete" }) }}
        </var-button>
      </article>
    </div>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      @change="load"
    />
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import type { LocalImageView, PagedResponse } from "lemmy-js-client";
import { RouterLink } from "vue-router";

import CursorPagination from "./CursorPagination.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import VarletImage from "./VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { confirmWithVarlet } from "../services/confirmation";
import { lemmyApi, requestError } from "../services/api";

const { formatDateTime, t } = useLocalization();
const page = ref<PagedResponse<LocalImageView>>();
const cursor = ref<string>();
const loading = ref(false);
const pendingAlias = ref<string>();
const error = ref("");
const notice = ref("");

async function load(nextCursor?: string) {
  cursor.value = nextCursor;
  loading.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.adminListMedia({
      page_cursor: cursor.value,
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    page.value = result.data;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("load_failed", { defaultValue: "Unable to load uploaded media." });
  } finally {
    loading.value = false;
  }
}

async function removeMedia(item: LocalImageView) {
  const filename = item.local_image.pictrs_alias;
  const confirmed = await confirmWithVarlet(
    t("delete_image_confirmation", {
      defaultValue: `Delete uploaded image ${filename}?`,
      filename,
    }),
    t("delete", { defaultValue: "Delete" }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;

  pendingAlias.value = filename;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.deleteMedia({ filename });
    if (result.state !== "success") throw requestError(result);
    notice.value = t("picture_deleted", {
      filename,
      defaultValue: `Deleted ${filename}.`,
    });
    const previous = page.value?.prev_page;
    const nextCursor =
      page.value?.items.length === 1 && previous ? previous : cursor.value;
    await load(nextCursor);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("failed_to_delete_picture", {
            filename,
            defaultValue: `Unable to delete ${filename}.`,
          });
  } finally {
    pendingAlias.value = undefined;
  }
}

onMounted(() => void load());
</script>

<style scoped>
.settings-card {
  display: grid;
  gap: 1rem;
}
.media-list {
  display: grid;
  gap: 0.75rem;
}
.media-row {
  display: grid;
  grid-template-columns: minmax(8rem, 12rem) minmax(0, 1fr) auto;
  align-items: center;
  gap: 1rem;
  padding-block: 0.75rem;
  border-bottom: 1px solid var(--color-outline, #8884);
}
.media-preview {
  min-width: 0;
  max-height: 8rem;
  overflow: hidden;
}
.media-meta {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
  overflow-wrap: anywhere;
}
.media-meta span,
.media-meta time {
  color: var(--color-on-surface-variant);
  font-size: 0.9rem;
}
@media (max-width: 40rem) {
  .media-row {
    grid-template-columns: minmax(5rem, 8rem) minmax(0, 1fr);
  }
  .media-row > var-button {
    grid-column: 2;
    justify-self: start;
  }
}
</style>
