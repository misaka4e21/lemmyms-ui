<template>
  <var-button
    :type="type"
    :native-type="nativeType"
    :disabled="disabled"
    :text="text"
    :aria-label="ariaLabel"
    @click="$emit('click', $event)"
  >
    {{ label }}
  </var-button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ButtonType } from "@varlet/ui";

import { useLocalization } from "../composables/useLocalization";

const props = withDefaults(
  defineProps<{
    labelKey: string;
    ariaLabelKey?: string;
    type?: ButtonType;
    nativeType?: "button" | "submit" | "reset";
    text?: boolean;
    disabled?: boolean;
  }>(),
  {
    type: "primary",
    nativeType: "button",
    text: false,
    disabled: false,
  },
);

defineEmits<{ click: [event: Event] }>();
const { t } = useLocalization();
const label = computed(() => t(props.labelKey));
const ariaLabel = computed(() =>
  props.ariaLabelKey ? t(props.ariaLabelKey) : undefined,
);
</script>
