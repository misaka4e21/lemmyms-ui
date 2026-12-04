<template>
  <div class="time-range-filter">
    <LocalizedSelect
      :label="t('time_range')"
      :model-value="modelValue"
      :options="options"
      @update:model-value="emit('update:modelValue', String($event))"
    />
    <var-button type="default" @click="customOpen = !customOpen">{{
      t("custom")
    }}</var-button>
    <div v-if="customOpen" class="custom-range">
      <var-input
        v-model="amount"
        type="number"
        min="0"
        :aria-label="t('number')"
      />
      <LocalizedSelect
        :label="t('unit')"
        :model-value="unit"
        :options="unitOptions"
        @update:model-value="unit = String($event)"
      />
      <var-button
        native-type="button"
        :disabled="!valid"
        @click="applyCustom"
        >{{ t("update") }}</var-button
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import LocalizedSelect from "./LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";

const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();
const { t } = useLocalization();
const presets = [
  "0days",
  "1hours",
  "6hours",
  "12hours",
  "1days",
  "1weeks",
  "1months",
  "3months",
  "6months",
  "1years",
];
const units = [
  "seconds",
  "minutes",
  "hours",
  "days",
  "weeks",
  "months",
  "years",
];
const customOpen = ref(false);
const amount = ref("0");
const unit = ref("days");
const valid = computed(() => /^\d+$/.test(amount.value));
const unitOptions = computed(() =>
  units.map(value => ({ value, label: t(value) })),
);
const options = computed(() => {
  const values = presets.includes(props.modelValue)
    ? presets
    : [...presets, props.modelValue];
  return values.map(value => ({
    value,
    label: formatInterval(value),
  }));
});
function formatInterval(value: string) {
  const match = /^(\d+)(seconds|minutes|hours|days|weeks|months|years)$/.exec(
    value,
  );
  if (!match) return value;
  const count = Number(match[1]);
  return count === 0
    ? t("all_time")
    : t(`n_${match[2]}`, {
        count,
        formattedCount: count,
        defaultValue: `${count} ${match[2]}`,
      });
}
watch(
  () => props.modelValue,
  value => {
    const match = /^(\d+)(seconds|minutes|hours|days|weeks|months|years)$/.exec(
      value,
    );
    if (match) {
      amount.value = match[1];
      unit.value = match[2];
    }
  },
  { immediate: true },
);
function applyCustom() {
  if (!valid.value) return;
  emit("update:modelValue", `${Number(amount.value)}${unit.value}`);
  customOpen.value = false;
}
</script>

<style scoped>
.time-range-filter,
.custom-range {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.5rem;
}
.custom-range {
  max-width: 24rem;
}
</style>
