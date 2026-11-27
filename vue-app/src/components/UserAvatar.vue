<template>
  <var-avatar
    class="user-avatar"
    :src="src"
    alt=""
    round
    :size="size"
  >
    {{ text.toUpperCase() }}
  </var-avatar>
</template>

<script setup lang="ts">
defineProps<{
  src?: string
  text: string
  size: string | number
}>()
</script>

<style>
.user-avatar .var-avatar__text {
  text-box: trim-both cap text;
  user-select: none;
}
</style>
