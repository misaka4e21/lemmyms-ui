<template>
  <var-popup
    :show="true"
    position="center"
    :close-on-click-overlay="false"
    :close-on-key-escape="false"
    :z-index="10000"
  >
    <div ref="card" @keydown.tab="trapFocus">
      <SpacedVarCard
        class="adult-consent-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adult-consent-title"
      >
        <template #title>
          <span id="adult-consent-title">
            {{ t("content_warning", { defaultValue: "Content warning" }) }}
          </span>
        </template>
        <MarkdownContent :source="contentWarning" />
        <div class="adult-consent-actions">
          <var-button type="primary" @click="continueToSite">
            {{ t("continue", { defaultValue: "Continue" }) }}
          </var-button>
          <var-button type="default" @click="router.back()">
            {{ t("go_back", { defaultValue: "Go back" }) }}
          </var-button>
        </div>
      </SpacedVarCard>
    </div>
  </var-popup>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import MarkdownContent from "./MarkdownContent.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { acceptAdultConsent } from "../services/consent";
import { sharedSiteSettings } from "../services/site";

const router = useRouter();
const { t } = useLocalization();
const card = ref<HTMLElement>();
const contentWarning = computed(
  () => sharedSiteSettings.value?.content_warning ?? "",
);

function continueToSite() {
  acceptAdultConsent();
  window.location.reload();
}

function trapFocus(event: KeyboardEvent) {
  const buttons = Array.from(
    card.value?.querySelectorAll<HTMLButtonElement>(
      ".adult-consent-actions button",
    ) ?? [],
  );
  if (!buttons.length) return;
  const first = buttons[0];
  const last = buttons[buttons.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(async () => {
  await nextTick();
  card.value
    ?.querySelector<HTMLButtonElement>(".adult-consent-actions button")
    ?.focus();
});
</script>

<style scoped>
.adult-consent-card {
  width: min(100%, 48rem);
  max-height: min(90vh, 48rem);
  overflow: auto;
  --card-padding: var(--space-5);
  --card-border-radius: var(--radius-md);
}

.adult-consent-actions {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-5);
}
</style>
