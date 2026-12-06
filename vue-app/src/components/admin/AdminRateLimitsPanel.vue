<template>
  <SpacedVarCard
    v-if="rateLimits.length"
    id="rate-limits"
    class="settings-card"
  >
    <template #title>{{
      t("rate_limiting", { defaultValue: "Rate limits" })
    }}</template>
    <p class="hint">
      {{
        t("rate_limit_help", {
          defaultValue: "Maximum requests followed by the interval in seconds.",
        })
      }}
    </p>
    <form class="form-grid" @submit.prevent="saveRateLimits">
      <template v-for="item in rateLimits" :key="item.key">
        <label
          >{{ item.label }} —
          {{ t("maximum", { defaultValue: "Maximum" }) }}
          <var-input v-model="item.max" type="number" min="1" />
        </label>
        <label
          >{{ item.label }} —
          {{ t("interval_seconds", { defaultValue: "Interval (seconds)" }) }}
          <var-input v-model="item.interval" type="number" min="1" />
        </label>
      </template>
      <div class="wide actions">
        <var-button type="primary" native-type="submit" :disabled="busy">{{
          t("save")
        }}</var-button>
      </div>
    </form>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { toRefs } from "vue";

import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import type { AdminSettingsApi, AdminSettingsState } from "./useAdminSettings";

const props = defineProps<{
  settings: AdminSettingsState;
  api: AdminSettingsApi;
}>();
const { busy, error, notice, rateLimits } = toRefs(props.settings);
const { saveRateLimits } = props.api;
const { t } = useLocalization();
</script>
