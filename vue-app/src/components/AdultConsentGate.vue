<template>
  <main
    class="adult-consent-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="adult-consent-title"
  >
    <section class="adult-consent-card">
      <h1 id="adult-consent-title">
        {{ t("content_warning", { defaultValue: "Content warning" }) }}
      </h1>
      <MarkdownContent :source="contentWarning" />
      <div class="adult-consent-actions">
        <button type="button" class="continue-button" @click="continueToSite">
          {{ t("continue", { defaultValue: "Continue" }) }}
        </button>
        <button type="button" @click="router.back()">
          {{ t("go_back", { defaultValue: "Go back" }) }}
        </button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";

import MarkdownContent from "./MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { acceptAdultConsent } from "../services/consent";
import { sharedSiteSettings } from "../services/site";

const router = useRouter();
const { t } = useLocalization();
const contentWarning = computed(
  () => sharedSiteSettings.value?.content_warning ?? "",
);

function continueToSite() {
  acceptAdultConsent();
  window.location.reload();
}
</script>

<style scoped>
.adult-consent-backdrop {
  position: fixed;
  z-index: 10000;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: auto;
  padding: 1.5rem;
  background: rgb(0 0 0 / 78%);
}
.adult-consent-card {
  display: grid;
  gap: 1.25rem;
  width: min(100%, 48rem);
  max-height: 100%;
  overflow: auto;
  padding: clamp(1.25rem, 4vw, 2.5rem);
  border-radius: 0.75rem;
  background: var(--color-surface, white);
  color: var(--color-on-surface, #222);
  box-shadow: 0 1rem 3rem rgb(0 0 0 / 30%);
}
.adult-consent-card h1 {
  margin: 0;
  font-size: 1.5rem;
}
.adult-consent-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.adult-consent-actions button {
  min-height: 2.75rem;
  padding: 0.65rem 1.1rem;
  border: 1px solid var(--color-outline, #888);
  border-radius: 0.5rem;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.adult-consent-actions .continue-button {
  border-color: var(--color-primary, #6200ee);
  background: var(--color-primary, #6200ee);
  color: white;
}
</style>
