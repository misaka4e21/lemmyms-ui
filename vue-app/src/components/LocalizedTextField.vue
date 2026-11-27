<template>
  <label class="localized-field">
    <span>{{ label }}</span>
    <var-input
      v-model="model"
      :type="type"
      :autocomplete="autocomplete"
      :required="required"
      :maxlength="maxlength"
      :aria-label="label"
      :aria-describedby="hint ? hintId : undefined"
    />
    <small v-if="hint" :id="hintId">{{ hint }}</small>
  </label>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";
import type { InputType } from "@varlet/ui";

import { useLocalization } from "../composables/useLocalization";

const props = withDefaults(
  defineProps<{
    labelKey: string;
    hintKey?: string;
    type?: InputType;
    autocomplete?: string;
    required?: boolean;
    maxlength?: number;
  }>(),
  { type: "text", autocomplete: "off", required: false },
);

const model = defineModel<string>({ default: "" });
const hintId = `hint-${useId()}`;
const { t } = useLocalization();
const label = computed(() => t(props.labelKey));
const hint = computed(() => (props.hintKey ? t(props.hintKey) : ""));
</script>

<style scoped>
.localized-field {
  display: grid;
  gap: 0.5rem;
}
.localized-field > span {
  font-weight: 600;
}
small {
  color: var(--color-on-surface-variant);
}
</style>
