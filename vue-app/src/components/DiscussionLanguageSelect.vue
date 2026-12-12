<template>
  <div class="language-select">
    <span :id="labelId">{{ label }}</span>
    <var-menu
      trigger="click"
      placement="bottom-start"
      :offset-y="4"
      close-on-click-reference
      @open="menuOpen = true"
      @close="
        menuOpen = false;
        search = '';
      "
    >
      <var-button
        native-type="button"
        class="language-trigger"
        :aria-labelledby="`${labelId} ${summaryId}`"
        :aria-expanded="menuOpen"
        :aria-controls="menuId"
      >
        <span :id="summaryId" class="language-summary">{{ summary }}</span>
        <var-icon name="menu-down" aria-hidden="true" />
      </var-button>
      <template #menu>
        <div
          :id="menuId"
          class="language-menu"
          role="group"
          :aria-label="label"
        >
          <var-input
            v-model="search"
            :hint="false"
            :placeholder="t('search')"
            :aria-label="t('search')"
            clearable
          />
          <div class="language-bulk-actions">
            <var-button
              native-type="button"
              size="small"
              text
              @click="selectAll"
              >{{ t("all") }}</var-button
            >
            <var-button
              native-type="button"
              size="small"
              text
              @click="emit('update:modelValue', [])"
              >{{ t("none") }}</var-button
            >
          </div>
          <div class="language-list">
            <label
              v-for="option in filteredOptions"
              :key="option.value"
              class="language-option"
            >
              <var-checkbox
                :aria-label="option.label"
                :model-value="modelValue.includes(option.value)"
                @update:model-value="toggle(option.value, $event)"
              />
              <span>{{ option.label }}</span>
            </label>
            <p v-if="!filteredOptions.length">
              {{ t("no_results", { defaultValue: "No results" }) }}
            </p>
          </div>
        </div>
      </template>
    </var-menu>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useLocalization } from "../composables/useLocalization";

const props = defineProps<{
  label: string;
  modelValue: number[];
  options: Array<{ label: string; value: number }>;
}>();
const emit = defineEmits<{ "update:modelValue": [value: number[]] }>();
const { t } = useLocalization();
const id = useId();
const labelId = `${id}-label`;
const summaryId = `${id}-summary`;
const menuId = `${id}-menu`;
const menuOpen = ref(false);
const search = ref("");
const filteredOptions = computed(() => {
  const query = search.value.trim().toLocaleLowerCase();
  return query
    ? props.options.filter(option =>
        option.label.toLocaleLowerCase().includes(query),
      )
    : props.options;
});
const summary = computed(() => {
  const count = props.modelValue.length;
  if (!count) return t("none");
  if (
    props.options.length &&
    props.options.every(option => props.modelValue.includes(option.value))
  )
    return `${t("all")} (${count})`;
  if (count > 3) return `${count} / ${props.options.length}`;
  return props.modelValue
    .map(
      value =>
        props.options.find(option => option.value === value)?.label ??
        String(value),
    )
    .join(", ");
});
function toggle(value: number, checked: boolean) {
  emit(
    "update:modelValue",
    checked
      ? [...new Set([...props.modelValue, value])]
      : props.modelValue.filter(item => item !== value),
  );
}
function selectAll() {
  emit("update:modelValue", [
    ...new Set([
      ...props.modelValue,
      ...props.options.map(option => option.value),
    ]),
  ]);
}
</script>

<style scoped>
.language-select {
  display: grid;
  gap: 0.35rem;
  font-size: 0.875rem;
}
.language-select :deep(.var-menu) {
  width: 100%;
}
.language-trigger {
  width: 100%;
  justify-content: space-between;
  max-width: 100%;
}
.language-summary {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.language-menu {
  width: min(28rem, calc(100vw - 2rem));
  padding: 0.75rem;
}
.language-list {
  max-height: 50vh;
  overflow-y: auto;
  margin: 0.75rem 0;
}
.language-bulk-actions {
  display: flex;
  gap: 0.5rem;
}
.language-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 2.5rem;
}
</style>
