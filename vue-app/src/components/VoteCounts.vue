<template>
  <span
    class="vote-counts"
    role="group"
    :aria-label="t('votes', { defaultValue: 'Votes' })"
  >
    <span
      v-if="showUpvotes"
      class="vote-count vote-count-up"
      role="img"
      :aria-label="voteLabel('number_of_upvotes', upvotes, 'upvotes')"
      :title="voteLabel('number_of_upvotes', upvotes, 'upvotes')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19V5m-6 6 6-6 6 6" />
      </svg>
      <span>{{ upvotes }}</span>
    </span>
    <span
      v-if="showDownvotes"
      class="vote-count vote-count-down"
      role="img"
      :aria-label="voteLabel('number_of_downvotes', downvotes, 'downvotes')"
      :title="voteLabel('number_of_downvotes', downvotes, 'downvotes')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 5v14m6-6-6 6-6-6" />
      </svg>
      <span>{{ downvotes }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { useLocalization } from "../composables/useLocalization";

withDefaults(
  defineProps<{
    upvotes: number;
    downvotes: number;
    showUpvotes?: boolean;
    showDownvotes?: boolean;
  }>(),
  { showUpvotes: true, showDownvotes: true },
);

const { t } = useLocalization();

function voteLabel(key: string, count: number, fallback: string) {
  return t(key, { count, formattedCount: count, defaultValue: fallback });
}
</script>

<style scoped>
.vote-counts {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  vertical-align: middle;
  white-space: nowrap;
}
.vote-count {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  padding: 0.12rem 0.4rem;
  border-radius: 999px;
  font-size: 0.82em;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
}
.vote-count svg {
  width: 0.9rem;
  height: 0.9rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2.25;
}
.vote-count-up {
  color: var(--color-success, #2e7d32);
  background: color-mix(
    in srgb,
    var(--color-success, #2e7d32) 12%,
    transparent
  );
}
.vote-count-down {
  color: var(--color-danger, #c62828);
  background: color-mix(in srgb, var(--color-danger, #c62828) 10%, transparent);
}
</style>
