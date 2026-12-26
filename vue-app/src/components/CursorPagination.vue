<template>
  <var-list
    v-if="infiniteScroll"
    :loading="pending"
    :error="Boolean(error)"
    :finished="!next"
    :immediate-check="true"
    :loading-text="t('loading')"
    :finished-text="t('no_more_items', { defaultValue: 'No more items' })"
    offset="240px"
    @load="loadNext"
  >
    <slot />
    <template #error>
      <div class="pagination-error" role="alert">
        <span>{{ error }}</span>
        <var-button
          type="default"
          size="small"
          :disabled="pending"
          @click="emit('retry')"
        >
          {{ t("retry", { defaultValue: "Retry" }) }}
        </var-button>
      </div>
    </template>
  </var-list>
  <template v-else>
    <slot />
    <div v-if="error" class="pagination-error" role="alert">
      <span>{{ error }}</span>
      <var-button
        type="default"
        size="small"
        :disabled="pending"
        @click="emit('retry')"
      >
        {{ t("retry", { defaultValue: "Retry" }) }}
      </var-button>
    </div>
    <div v-if="pending" class="pagination-loading" role="status">
      <var-loading type="circle" size="mini" aria-hidden="true" />
      <span>{{ t("loading", { defaultValue: "Loading" }) }}</span>
    </div>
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
          :disabled="!previous || pending"
          :aria-label="t('previous', { defaultValue: 'Previous' })"
          @click="navigate(previous)"
        >
          <var-icon aria-hidden="true" name="chevron-left" />
        </var-button>
        <var-button
          class="pagination-icon-button"
          type="default"
          text
          :disabled="!next || pending"
          :aria-label="t('next', { defaultValue: 'Next' })"
          @click="navigate(next)"
        >
          <var-icon aria-hidden="true" name="chevron-right" />
        </var-button>
        <var-button
          v-if="showFirstPage"
          type="default"
          text
          :disabled="pending"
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
import { computed } from "vue";
import { useRoute } from "vue-router";
import type { PaginationCursor } from "lemmy-js-client";
import { useLocalization } from "../composables/useLocalization";
import { navigationPending } from "../router";
import { currentUser } from "../services/session";

const props = defineProps<{
  previous?: PaginationCursor;
  next?: PaginationCursor;
  loading?: boolean;
  error?: string;
}>();
const emit = defineEmits<{
  change: [cursor?: PaginationCursor, options?: { append: boolean }];
  retry: [];
}>();
const route = useRoute();
const { t } = useLocalization();
const infiniteScroll = computed(
  () =>
    currentUser.value?.local_user_view.local_user.infinite_scroll_enabled ===
    true,
);
const pending = computed(
  () => props.loading ?? navigationPending.value === true,
);
const showFirstPage = computed(() => {
  const current = route?.query?.cursor;
  return !props.previous && !props.next && typeof current === "string";
});

function navigate(cursor?: PaginationCursor) {
  emit("change", cursor, { append: false });
}

function loadNext() {
  if (pending.value) return;
  if (props.error) {
    emit("retry");
    return;
  }
  if (!props.next) return;
  emit("change", props.next, { append: true });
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

.pagination-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-block: 0.5rem;
  color: var(--color-danger);
}

.pagination-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  margin-block: 0.5rem;
  color: var(--text-secondary);
}
</style>
