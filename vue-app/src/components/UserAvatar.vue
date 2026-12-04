<template>
  <var-avatar
    class="user-avatar"
    :src="avatarSource"
    alt=""
    round
    :size="size"
    @error="onError"
  >
    {{ text.toUpperCase() }}
  </var-avatar>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { effectiveUserPreferences } from "../services/session";

const props = defineProps<{
  src?: string;
  text: string;
  size: string | number;
}>();
const failedSource = ref<string>();
watch(
  () => props.src,
  () => {
    failedSource.value = undefined;
  },
);
const avatarSource = computed(() =>
  effectiveUserPreferences.value.show_avatars &&
  props.src !== failedSource.value
    ? props.src
    : undefined,
);
function onError(event: Event) {
  if (
    (event.target as HTMLImageElement | null)?.getAttribute("src") === props.src
  )
    failedSource.value = props.src;
}
</script>

<style>
.user-avatar .var-avatar__text {
  text-box: trim-both cap text;
  user-select: none;
}
</style>
