<template>
  <TopbarIconButton :label="t('theme')" @click="toggleTheme">
    <var-icon
      aria-hidden="true"
      :name="resolvedTheme === 'dark' ? 'white-balance-sunny' : 'weather-night'"
    />
  </TopbarIconButton>
</template>

<script setup lang="ts">
import { useLocalization } from "../composables/useLocalization";
import { resolvedTheme, toggleTheme } from "../services/theme";
import TopbarIconButton from "./layout/TopbarIconButton.vue";

const { t } = useLocalization();
</script>
