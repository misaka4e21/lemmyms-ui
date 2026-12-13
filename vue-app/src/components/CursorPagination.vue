<template>
  <var-list
    v-if="infiniteScroll"
    v-model:loading="loading"
    :finished="!next"
    :immediate-check="true"
    :loading-text="t('loading')"
    :finished-text="t('no_more_items', { defaultValue: 'No more items' })"
    offset="240px"
    @load="loadNext"
  >
    <slot />
  </var-list>
  <template v-else>
    <slot />
    <nav
      v-if="previous || next || showFirstPage"
      class="pagination"
      :aria-label="t('pagination', { defaultValue: 'Pagination' })"
    >
      <var-space align="center" justify="center">
        <var-button
          class="pagination-icon-button"
          type="default"
          text
          :disabled="!previous"
          :aria-label="t('previous', { defaultValue: 'Previous' })"
          @click="navigate(previous)"
        >
          <var-icon aria-hidden="true" name="chevron-left" />
        </var-button>
        <var-button
          class="pagination-icon-button"
          type="default"
          text
          :disabled="!next"
          :aria-label="t('next', { defaultValue: 'Next' })"
          @click="navigate(next)"
        >
          <var-icon aria-hidden="true" name="chevron-right" />
        </var-button>
        <var-button
          v-if="showFirstPage"
          type="default"
          text
          :aria-label="t('back_to_first_page')"
          @click="navigate(undefined)"
        >
          {{ t("back_to_first_page") }}
        </var-button>
      </var-space>
    </nav>
  </template>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import type { PaginationCursor } from "lemmy-js-client";
import { useLocalization } from "../composables/useLocalization";
import { navigationPending } from "../router";
import { currentUser } from "../services/session";

const props = defineProps<{
  previous?: PaginationCursor;
  next?: PaginationCursor;
}>();
const emit = defineEmits<{ change: [cursor?: string] }>();
const route = useRoute();
const { t } = useLocalization();
const loading = ref(false);
const infiniteScroll = computed(
  () =>
    currentUser.value?.local_user_view.local_user.infinite_scroll_enabled ===
    true,
);
const showFirstPage = computed(() => {
  const current = route?.query?.cursor;
  return !props.previous && !props.next && typeof current === "string";
});
watch(navigationPending, pending => {
  if (!pending) loading.value = false;
});
watch(infiniteScroll, enabled => {
  if (!enabled) loading.value = false;
});
function navigate(cursor?: PaginationCursor) {
  emit("change", cursor);
}

function loadNext() {
  if (!props.next) return;
  navigate(props.next);
}
</script>

<style scoped>
.pagination {
  margin-block: 1rem;
}

.pagination-icon-button {
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
}

</style>
