<template>
  <component
    :is="inline ? 'span' : 'div'"
    :class="revealed ? 'spoiled' : 'spoiler-blurred'"
    :role="isButton && !revealed ? 'button' : undefined"
    :tabindex="isButton && !revealed ? 0 : undefined"
    :aria-expanded="isButton ? String(revealed) : undefined"
    :aria-label="
      isButton && !revealed
        ? t('spoiler', { defaultValue: 'Spoiler' })
        : undefined
    "
    @click="onClick"
    @keydown="onKeydown"
  >
    <component
      :is="inline ? 'span' : 'div'"
      class="spoiler-content"
      :inert="isButton && !revealed ? true : undefined"
      :aria-hidden="isButton && !revealed ? 'true' : undefined"
    >
      <slot />
    </component>
  </component>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useLocalization } from "../composables/useLocalization";

const props = withDefaults(
  defineProps<{
    inline?: boolean;
    insideLink?: boolean;
  }>(),
  {
    inline: false,
    insideLink: false,
  },
);

const { t } = useLocalization();
const revealed = ref(false);
const isButton = computed(() => !props.insideLink);

const INTERACTIVE_SELECTOR = [
  "a",
  "area",
  "audio",
  "button",
  "details",
  "embed",
  "iframe",
  "img",
  "input",
  "map",
  "object",
  "option",
  "select",
  "textarea",
  "track",
  "video",
  ".lightbox",
].join(",");

function isInteractive(event: MouseEvent) {
  if (event.defaultPrevented) return true;
  const target = event.target;
  return (
    target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
  );
}

function hasTextSelection() {
  return (window.getSelection()?.toString() ?? "") !== "";
}

function onClick(event: MouseEvent) {
  if (!revealed.value) {
    revealed.value = true;
    event.preventDefault();
    return;
  }

  if (!isButton.value) return;
  if (isInteractive(event) || hasTextSelection()) return;

  revealed.value = false;
}

function onKeydown(event: KeyboardEvent) {
  if (!isButton.value) return;
  if (event.key !== "Enter" && event.key !== " ") return;

  event.preventDefault();
  revealed.value = !revealed.value;
}
</script>
