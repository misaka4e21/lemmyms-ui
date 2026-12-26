<template>
  <div v-if="isAdmin" class="vote-details">
    <var-button type="default" text :disabled="loading" @click="toggle">
      {{ t("votes", { defaultValue: "Votes" }) }}
    </var-button>
    <section
      v-if="open"
      class="vote-panel"
      :aria-label="t('votes', { defaultValue: 'Votes' })"
    >
      <p v-if="loading && !hasLoaded" role="status">
        {{ t("loading", { defaultValue: "Loading votes…" }) }}
      </p>
      <ul>
        <li v-for="vote in items" :key="vote.creator.id">
          <RouterLink :to="objectPath('person', vote.creator)">{{
            vote.creator.display_name || vote.creator.name
          }}</RouterLink>
          <span :aria-label="vote.is_upvote ? t('upvote') : t('downvote')">{{
            vote.is_upvote ? "▲" : "▼"
          }}</span>
        </li>
      </ul>
      <CursorPagination
        :previous="prevPage"
        :next="nextPage"
        :loading="loading"
        :error="error"
        @change="load"
        @retry="retry"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref, watch } from "vue";
import type { VoteView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import { useCursorList } from "../composables/useCursorList";
import CursorPagination from "./CursorPagination.vue";
import { useLocalization } from "../composables/useLocalization";
import { currentUser } from "../services/session";
import { lemmyApi, requestError } from "../services/api";

const props = defineProps<{
  kind: "post" | "comment";
  id: number;
  revision?: string | number;
}>();
const { t } = useLocalization();
const isAdmin = computed(
  () => currentUser.value?.local_user_view.local_user.admin === true,
);
const open = ref(false);

const { items, prevPage, nextPage, loading, error, hasLoaded, load, retry } =
  useCursorList<VoteView>({
    fetchPage: async cursor => {
      const result =
        props.kind === "post"
          ? await lemmyApi.listPostLikes({
              post_id: props.id,
              page_cursor: cursor,
              limit: 20,
            })
          : await lemmyApi.listCommentLikes({
              comment_id: props.id,
              page_cursor: cursor,
              limit: 20,
            });
      if (result.state !== "success") throw requestError(result);
      return result.data;
    },
    failureMessage: cause =>
      cause instanceof Error
        ? cause.message
        : t("load_failed", { defaultValue: "Unable to load vote details." }),
  });

function toggle() {
  open.value = !open.value;
  if (open.value) void load();
}

watch(
  () => props.revision,
  () => {
    if (open.value) void load();
  },
);
</script>

<style scoped>
.vote-panel {
  display: grid;
  gap: 0.5rem;
  min-width: min(100%, 20rem);
  padding: 0.75rem;
  background: var(--color-surface-container-low);
  border-radius: var(--radius-md);
}
.vote-panel ul {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.vote-panel li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
</style>
