<template>
  <span
    v-if="cakeDay"
    class="cake-day-badge"
    role="img"
    :title="label"
    :aria-label="label"
    >🎂</span
  >
</template>

<script setup lang="ts">
import { computed } from "vue";
import { isCakeDay } from "../services/date";
import { useLocalization } from "../composables/useLocalization";

const props = defineProps<{ publishedAt?: string; name: string }>();
const { t } = useLocalization();
const cakeDay = computed(
  () => (props.publishedAt ? isCakeDay(props.publishedAt) : false),
);
const label = computed(() =>
  t("cake_day_info", {
    creator_name: props.name,
    defaultValue: "Today is this account's cake day.",
  }),
);
</script>

<style scoped>
.cake-day-badge {
  margin-inline-start: 0.25rem;
  font-size: 0.95em;
}
</style>
