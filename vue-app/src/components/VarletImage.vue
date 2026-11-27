<template>
  <span class="varlet-image-viewer">
    <var-image
      class="content-image"
      :class="className"
      :src="src"
      :alt="alt"
      :title="title"
      :fit="fit"
      :width="width"
      :height="height"
      :radius="radius"
      :loading="loading"
      :lazy="lazy"
      @click="previewOpen = true"
      @error="emit('error', $event)"
    />
    <var-image-preview
      v-if="previewOpen"
      v-model:show="previewOpen"
      :images="[resolvedPreviewSrc]"
      closeable
    />
  </span>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";

const props = withDefaults(
  defineProps<{
    src: string;
    previewSrc?: string;
    className?: string;
    alt?: string;
    title?: string;
    fit?: "fill" | "contain" | "cover" | "none" | "scale-down";
    width?: string | number;
    height?: string | number;
    radius?: string | number;
    loading?: string;
    lazy?: boolean;
  }>(),
  {
    fit: "contain",
    loading: "lazy",
    lazy: true,
  },
);
const emit = defineEmits<{ error: [event: Event] }>();

const previewOpen = ref(false);
const resolvedPreviewSrc = computed(() =>
  props.previewSrc && isImageSource(props.previewSrc)
    ? props.previewSrc
    : props.src,
);

function isImageSource(source: string) {
  if (source.startsWith("data:image/")) return true;

  try {
    const path = new URL(source, window.location.href).pathname;
    return (
      /\.(?:avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(path) ||
      /\/(?:api\/v[34]\/image|pictrs\/image|api\/v4\/file)\//i.test(path)
    );
  } catch {
    return false;
  }
}
</script>

<style scoped>
.content-image {
  max-width: 100%;
  max-height: 40rem;
  vertical-align: middle;
}
.varlet-image-viewer {
  display: inline-block;
  max-width: 100%;
  max-height: 40rem;
  vertical-align: middle;
}
</style>
