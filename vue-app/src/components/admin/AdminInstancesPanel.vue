<template>
  <SpacedVarCard id="instance-policy" class="settings-card">
    <template #title>{{
      t("instances", { defaultValue: "Instance policy" })
    }}</template>
    <form class="policy-form" @submit.prevent="saveInstancePolicy">
      <label
        >{{ t("domain", { defaultValue: "Domain" })
        }}<var-input
          v-model="instanceDomain"
          :hint="false"
          placeholder="instance.example"
      /></label>
      <label
        >{{ t("reason", { defaultValue: "Reason" })
        }}<var-input v-model="instanceReason"
      /></label>
      <label
        >{{
          t("days_until_expiration", {
            defaultValue: "Block duration in days",
          })
        }}<var-input v-model="instanceDays" type="number" min="1"
      /></label>
      <var-button
        type="primary"
        native-type="submit"
        :disabled="busy || !instanceDomain.trim() || !instanceReason.trim()"
        >{{ t("block", { defaultValue: "Block instance" }) }}</var-button
      >
      <var-button
        type="default"
        :disabled="busy || !instanceDomain.trim() || !instanceReason.trim()"
        @click="allowInstance"
        >{{ t("allow", { defaultValue: "Allow instance" }) }}</var-button
      >
    </form>
    <p v-if="policyError" class="error" role="alert">{{ policyError }}</p>
    <ul class="instance-list">
      <li v-for="item in instances" :key="item.instance.id">
        <a
          :href="`https://${item.instance.domain}`"
          target="_blank"
          rel="noopener noreferrer"
          >{{ item.instance.domain }}</a
        >
        <span v-if="item.blocked">{{
          t("blocked", { defaultValue: "Blocked" })
        }}</span>
        <span v-else-if="item.allowed">{{
          t("allowed", { defaultValue: "Allowed" })
        }}</span>
        <var-button
          v-if="item.blocked"
          type="default"
          size="small"
          :disabled="busy"
          @click="removeInstanceBlock(item.instance.domain)"
          >{{ t("unblock", { defaultValue: "Unblock" }) }}</var-button
        >
        <var-button
          v-else-if="item.allowed"
          type="default"
          size="small"
          :disabled="busy"
          @click="removeInstanceAllow(item.instance.domain)"
          >{{ t("remove_allow", { defaultValue: "Remove allow" }) }}</var-button
        >
      </li>
    </ul>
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
const {
  busy,
  instanceDays,
  instanceDomain,
  instanceReason,
  instances,
  notice,
  policyError,
} = toRefs(props.settings);
const {
  allowInstance,
  removeInstanceAllow,
  removeInstanceBlock,
  saveInstancePolicy,
} = props.api;
const { t } = useLocalization();
</script>
