<template>
  <var-paper class="feed-toolbar" variant="standard" :elevation="0">
    <div class="feed-toolbar__row">
      <var-segmented-buttons
        class="feed-toolbar__segments"
        :model-value="listingType"
        :options="listingOptions"
        :checkmark="false"
        size="small"
        @update:model-value="$emit('update:listingType', String($event))"
      />
      <var-segmented-buttons
        class="feed-toolbar__segments"
        :model-value="contentType"
        :options="contentOptions"
        :checkmark="false"
        size="small"
        @update:model-value="$emit('update:contentType', String($event))"
      />
      <div class="feed-toolbar__actions">
        <LocalizedSelect
          class="feed-toolbar__select"
          hide-label
          :label="t('sort')"
          :model-value="sort"
          :options="sortOptions"
          @update:model-value="$emit('update:sort', String($event))"
        />
        <LocalizedSelect
          class="feed-toolbar__select"
          hide-label
          :label="t('view', { defaultValue: 'View' })"
          :model-value="view"
          :options="viewOptions"
          @update:model-value="$emit('update:view', String($event))"
        />
        <var-button
          class="feed-toolbar__filter"
          type="default"
          @click="filtersOpen = true"
        >
          <var-icon name="menu" aria-hidden="true" />
          <span>{{ t("filters", { defaultValue: "Filters" }) }}</span>
        </var-button>
      </div>
    </div>
  </var-paper>

  <var-popup
    v-model:show="filtersOpen"
    position="bottom"
    class="feed-filters-popup"
  >
    <section
      class="feed-filters"
      :aria-label="t('filters', { defaultValue: 'Filters' })"
    >
      <header class="feed-filters__header">
        <strong>{{ t("filters", { defaultValue: "Filters" }) }}</strong>
        <var-button type="default" text @click="filtersOpen = false">{{
          t("close", { defaultValue: "Close" })
        }}</var-button>
      </header>
      <TimeRangeFilter
        :model-value="time"
        @update:model-value="$emit('update:time', $event)"
      />
      <label class="feed-filters__check">
        <var-checkbox
          :model-value="showHidden"
          @update:model-value="$emit('update:showHidden', Boolean($event))"
        />
        <span>{{ t("show_hidden", { defaultValue: "Show hidden" }) }}</span>
      </label>
      <label class="feed-filters__check">
        <var-checkbox
          :model-value="showRead"
          @update:model-value="$emit('update:showRead', Boolean($event))"
        />
        <span>{{ t("show_read", { defaultValue: "Show read" }) }}</span>
      </label>
      <label class="feed-filters__check">
        <var-checkbox
          :model-value="hideMedia"
          @update:model-value="$emit('update:hideMedia', Boolean($event))"
        />
        <span>{{
          t("hide_posts_with_media", {
            defaultValue: "Hide posts with media",
          })
        }}</span>
      </label>
    </section>
  </var-popup>
</template>

<script setup lang="ts">
import { ref } from "vue";
import LocalizedSelect from "../LocalizedSelect.vue";
import TimeRangeFilter from "../TimeRangeFilter.vue";
import { useLocalization } from "../../composables/useLocalization";

withDefaults(
  defineProps<{
    listingType: string;
    contentType: string;
    sort: string;
    view: string;
    time: string;
    showHidden: boolean;
    showRead: boolean;
    hideMedia: boolean;
    listingOptions: Array<{ label: string; value: string }>;
    contentOptions: Array<{ label: string; value: string }>;
    sortOptions: Array<{ label: string; value: string }>;
    viewOptions: Array<{ label: string; value: string }>;
  }>(),
  {
    showHidden: false,
    showRead: true,
    hideMedia: false,
  },
);

defineEmits<{
  "update:listingType": [value: string];
  "update:contentType": [value: string];
  "update:sort": [value: string];
  "update:view": [value: string];
  "update:time": [value: string];
  "update:showHidden": [value: boolean];
  "update:showRead": [value: boolean];
  "update:hideMedia": [value: boolean];
}>();

const { t } = useLocalization();
const filtersOpen = ref(false);
</script>

<style scoped>
.feed-toolbar {
  position: sticky;
  top: var(--shell-topbar-height);
  z-index: var(--z-feed-toolbar, 20);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-panel);
  border: 1px solid color-mix(in srgb, var(--divider) 65%, transparent);
  border-radius: var(--radius-md);
  box-shadow: 0 6px 24px rgb(0 0 0 / 4%);
}

.feed-toolbar__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.feed-toolbar__segments {
  flex: 0 0 auto;
}

.feed-toolbar__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-start: auto;
}

.feed-toolbar__select {
  flex: 0 0 auto;
}

.feed-toolbar__select :deep(.var-select) {
  min-width: 7rem;
}

.feed-toolbar__filter {
  flex: 0 0 auto;
  gap: var(--space-1);
}

.feed-filters {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-4);
  padding-bottom: max(var(--space-4), env(safe-area-inset-bottom));
  background: var(--surface-panel);
}

.feed-filters__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.feed-filters__check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

@media (max-width: 47.999rem) {
  .feed-toolbar {
    margin-inline: calc(var(--shell-padding) * -1);
    border-radius: 0;
  }

  .feed-toolbar__row {
    padding-inline: var(--space-1);
  }

  .feed-toolbar__actions {
    margin-inline-start: 0;
  }

  .feed-toolbar__actions {
    flex-wrap: wrap;
  }
}
</style>
