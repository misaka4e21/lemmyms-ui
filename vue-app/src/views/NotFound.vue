<template>
  <section class="message" aria-labelledby="page-title">
    <h1 id="page-title" tabindex="-1">Page not found</h1>
    <p>The address may be incorrect or the page may have moved.</p>
    <RouterLink to="/">Return to home</RouterLink>
  </section>
</template>

<script setup lang="ts">
import { RouterLink } from "vue-router";
</script>

<style scoped>
.message {
  max-width: 42rem;
  margin: 4rem auto;
  padding: 2rem;
}
</style>
