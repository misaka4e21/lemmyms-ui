<template>
  <var-avatar class="user-avatar" :src="avatarSource" alt="" round :size="size">
    {{ text.toUpperCase() }}
  </var-avatar>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { effectiveUserPreferences } from "../services/session";

const props = defineProps<{
  src?: string;
  text: string;
  size: string | number;
}>();
const avatarSource = computed(() =>
  effectiveUserPreferences.value.show_avatars ? props.src : undefined,
);
</script>

<style>
.user-avatar .var-avatar__text {
  text-box: trim-both cap text;
  user-select: none;
}
</style>
