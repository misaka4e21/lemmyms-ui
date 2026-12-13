<template>
  <SpacedVarCard id="site-ip-policy" class="settings-card">
    <template #title>
      {{ t("site_ip_policy", { defaultValue: "Site IP policy" }) }}
    </template>
    <form class="form-grid" @submit.prevent="savePolicy">
      <label>
        {{
          t("ip_history_limit", {
            defaultValue: "IP history rows per account",
          })
        }}
        <var-input
          :model-value="String(form.ip_history_limit ?? 0)"
          type="number"
          min="0"
          max="100"
          :aria-label="
            t('ip_history_limit', {
              defaultValue: 'IP history rows per account',
            })
          "
          @update:model-value="form.ip_history_limit = Number($event)"
        />
      </label>
      <label class="toggle">
        <var-checkbox v-model="form.admin_ip_allowlist_enabled" />
        <span>
          {{
            t("admin_ip_allowlist_enabled", {
              defaultValue: "Require an administrator IP allowlist",
            })
          }}
        </span>
      </label>
      <p class="hint wide">
        {{
          t("admin_ip_allowlist_hint", {
            defaultValue:
              "Enabling the allowlist requires at least one administrator-allow rule.",
          })
        }}
      </p>
      <div class="wide actions">
        <var-button
          type="primary"
          native-type="submit"
          :disabled="busy"
        >
          {{ t("save", { defaultValue: "Save" }) }}
        </var-button>
      </div>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
  </SpacedVarCard>

  <AdminScreenedIpsPanel />
  <AdminSecurityLogsPanel />
</template>

<script setup lang="ts">
import { toRefs } from "vue";

import AdminScreenedIpsPanel from "./AdminScreenedIpsPanel.vue";
import AdminSecurityLogsPanel from "./AdminSecurityLogsPanel.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import type { AdminSettingsApi, AdminSettingsState } from "./useAdminSettings";

const props = defineProps<{
  settings: AdminSettingsState;
  api: AdminSettingsApi;
}>();
const { busy, error, form, notice } = toRefs(props.settings);
const { saveSite } = props.api;
const { t } = useLocalization();

async function savePolicy() {
  await saveSite();
}
</script>

