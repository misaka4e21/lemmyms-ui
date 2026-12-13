<template>
  <section class="message" aria-labelledby="page-title">
    <h1 id="page-title" tabindex="-1">
      {{ t("not_found_page_title", { defaultValue: "Page not found" }) }}
    </h1>
    <p>
      {{
        t("not_found_page_message", {
          defaultValue: "The address may be incorrect or the page may have moved.",
        })
      }}
    </p>
    <RouterLink to="/">
      {{
        t("not_found_return_home_button", { defaultValue: "Return to home" })
      }}
    </RouterLink>
  </section>
</template>

<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useLocalization } from "../composables/useLocalization";

const { t } = useLocalization();
</script>

<style scoped>
.message {
  max-width: 40rem;
  margin: 4rem auto;
  padding: 2rem;
}
</style>
