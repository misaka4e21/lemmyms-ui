<template>
  <var-button
    class="topbar-icon-button"
    type="default"
    text
    :title="t('theme')"
    :aria-label="t('theme')"
    @click="toggleTheme"
    round
  >
    <var-icon
      aria-hidden="true"
      :name="resolvedTheme === 'dark' ? 'white-balance-sunny' : 'weather-night'"
    />
  </var-button>
</template>

<script setup lang="ts">
import { useLocalization } from "../composables/useLocalization";
import { resolvedTheme, toggleTheme } from "../services/theme";

const { t } = useLocalization();
</script>
