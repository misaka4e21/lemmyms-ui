<template>
  <div class="image-picker">
    <span class="label">{{ label }}</span>
    <VarletImage
      v-if="currentUrl"
      class="current-image"
      :src="currentUrl"
      :alt="label"
    />
    <var-button
      v-if="currentUrl"
      text
      type="default"
      :disabled="disabled"
      @click="$emit('remove')"
      >{{ t("remove") }} {{ label }}</var-button
    >
    <var-uploader
      v-model="files"
      :accept="accept"
      :maxlength="1"
      :disabled="disabled"
      :aria-label="label"
    />
  </div>
</template>

<script setup lang="ts">
import { useLocalization } from "../composables/useLocalization";
import VarletImage from "./VarletImage.vue";
import type { ImageUploadFile } from "./image-upload";

withDefaults(
  defineProps<{
    label: string;
    currentUrl?: string;
    disabled?: boolean;
    accept?: string;
  }>(),
  { disabled: false, accept: "image/*" },
);
defineEmits<{ remove: [] }>();
const files = defineModel<ImageUploadFile[]>({ default: () => [] });
const { t } = useLocalization();
</script>

<style scoped>
.image-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.label {
  flex-basis: 100%;
  font-weight: 600;
}
.current-image {
  width: auto;
  max-width: min(100%, 16rem);
  max-height: 9rem;
  object-fit: contain;
  border-radius: var(--radius-sm);
}
</style>
