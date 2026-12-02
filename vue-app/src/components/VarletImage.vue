<template>
  <span v-if="shouldRender" class="varlet-image-viewer">
    <var-image
      class="content-image"
      :class="[className, { 'content-image-blurred': isBlurred }]"
      :src="src"
      :alt="alt"
      :title="title"
      :fit="fit"
      :width="width"
      :height="height"
      :radius="radius"
      :loading="loading"
      :lazy="lazy"
      @click="openImage"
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
import { effectiveUserPreferences } from "../services/session";
import { adultConsentRequired } from "../services/consent";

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
    sensitive?: boolean;
    loading?: string;
    lazy?: boolean;
  }>(),
  {
    fit: "contain",
    loading: "lazy",
    lazy: true,
    sensitive: false,
  },
);
const emit = defineEmits<{ error: [event: Event] }>();

const previewOpen = ref(false);
const imageRevealed = ref(false);
const shouldRender = computed(() => {
  const preferences = effectiveUserPreferences.value;
  return (
    preferences.show_media &&
    !adultConsentRequired.value &&
    (preferences.animated_images_enabled ||
      (!isAnimatedImage(props.src) && !isAnimatedImage(props.previewSrc ?? "")))
  );
});
const isBlurred = computed(
  () =>
    props.sensitive &&
    effectiveUserPreferences.value.show_nsfw &&
    effectiveUserPreferences.value.blur_nsfw &&
    !imageRevealed.value,
);
const resolvedPreviewSrc = computed(() =>
  props.previewSrc && isImageSource(props.previewSrc)
    ? props.previewSrc
    : props.src,
);

function openImage() {
  if (isBlurred.value) {
    imageRevealed.value = true;
    return;
  }
  previewOpen.value = true;
}

function isAnimatedImage(source: string) {
  if (!source) return false;
  try {
    return /\.gif$/i.test(new URL(source, window.location.href).pathname);
  } catch {
    return /\.gif(?:[?#]|$)/i.test(source);
  }
}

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
.content-image-blurred {
  filter: blur(1rem);
}
.varlet-image-viewer {
  display: inline-block;
  max-width: 100%;
  max-height: 40rem;
  vertical-align: middle;
}
</style>
