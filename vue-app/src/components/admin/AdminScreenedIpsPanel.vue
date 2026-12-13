<template>
  <SpacedVarCard id="screened-ips" class="settings-card">
    <template #title>
      {{ t("screened_ips", { defaultValue: "Screened IP rules" }) }}
    </template>
    <form class="policy-form" @submit.prevent="runFilter">
      <label>
        {{ t("ip_address_or_range", { defaultValue: "Address or CIDR" }) }}
        <var-input
          v-model="filter"
          class="screened-ip-filter"
          :aria-label="
            t('ip_address_or_range', { defaultValue: 'Address or CIDR' })
          "
          :hint="false"
        />
      </label>
      <var-button type="primary" native-type="submit" :disabled="loading">
        {{ t("filter", { defaultValue: "Filter" }) }}
      </var-button>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>

    <form class="rule-form" @submit.prevent="saveRule">
      <label>
        {{ t("ip_address_or_range", { defaultValue: "Address or CIDR" }) }}
        <var-input
          v-model="form.ip_address"
          :aria-label="
            t('ip_address_or_range', { defaultValue: 'Address or CIDR' })
          "
          :hint="false"
        />
      </label>
      <label>
        {{ t("action", { defaultValue: "Action" }) }}
        <var-select v-model="form.action" class="rule-action-select">
          <template #selected>{{ actionLabel(form.action) }}</template>
          <var-option
            v-for="action in screenedIpActions"
            :key="action"
            :value="action"
            :label="actionLabel(action)"
          >
            {{ actionLabel(action) }}
          </var-option>
        </var-select>
      </label>
      <var-button
        type="primary"
        native-type="submit"
        :disabled="busy || !form.ip_address.trim()"
      >
        {{
          editingId
            ? t("save", { defaultValue: "Save" })
            : t("add_rule", { defaultValue: "Add rule" })
        }}
      </var-button>
      <var-button
        v-if="editingId"
        type="default"
        :disabled="busy"
        @click="resetForm"
      >
        {{ t("cancel", { defaultValue: "Cancel" }) }}
      </var-button>
    </form>

    <p v-if="loading && !rules.length" role="status">
      {{ t("loading", { defaultValue: "Loading rules…" }) }}
    </p>
    <ul v-else-if="rules.length" class="rule-list">
      <li v-for="rule in rules" :key="rule.id" class="rule-item">
        <div>
          <strong>{{ rule.ip_address }}</strong>
          <span>{{ actionLabel(rule.action) }}</span>
          <span>
            {{
              t("match_count", {
                count: rule.match_count,
                defaultValue: `Matches: ${rule.match_count}`,
              })
            }}
          </span>
          <span>
            {{
              rule.last_match_at
                ? formatDateTime(rule.last_match_at)
                : t("never", { defaultValue: "Never" })
            }}
          </span>
        </div>
        <var-button type="default" size="small" :disabled="busy" @click="editRule(rule)">
          {{ t("edit", { defaultValue: "Edit" }) }}
        </var-button>
        <var-button
          type="danger"
          size="small"
          :disabled="busy"
          @click="removeRule(rule)"
        >
          {{ t("delete", { defaultValue: "Delete" }) }}
        </var-button>
      </li>
    </ul>
    <p v-else>{{ t("no_screened_ips", { defaultValue: "No screened IP rules." }) }}</p>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";

import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  createScreenedIp,
  deleteScreenedIp,
  editScreenedIp,
  listScreenedIps,
  screenedIpActions,
  screenedIpActionLabelKey,
  type ScreenedIpAction,
  type ScreenedIpView,
} from "../../services/adminSecurity";

const { formatDateTime, t } = useLocalization();
const rules = ref<ScreenedIpView[]>([]);
const filter = ref("");
const loading = ref(false);
const busy = ref(false);
const error = ref("");
const notice = ref("");
const editingId = ref<number>();
const form = reactive({
  ip_address: "",
  action: "block" as ScreenedIpAction,
});
let filterTimer: ReturnType<typeof setTimeout> | undefined;
let requestSequence = 0;

const actionFallbacks: Record<ScreenedIpAction, string> = {
  block: "Block",
  allow: "Allow",
  allow_admin: "Administrator allow",
};

function actionLabel(action: ScreenedIpAction) {
  return t(screenedIpActionLabelKey(action), {
    defaultValue: actionFallbacks[action],
  });
}

function clearFilterTimer() {
  if (filterTimer !== undefined) {
    clearTimeout(filterTimer);
    filterTimer = undefined;
  }
}

function scheduleFilter() {
  clearFilterTimer();
  filterTimer = setTimeout(() => {
    void loadRules();
  }, 300);
}

async function loadRules() {
  const sequence = ++requestSequence;
  loading.value = true;
  error.value = "";
  try {
    const result = await listScreenedIps({
      filter: filter.value.trim() || undefined,
    });
    if (sequence !== requestSequence) return;
    rules.value = result;
  } catch (cause) {
    if (sequence !== requestSequence) return;
    error.value =
      cause instanceof Error
        ? cause.message
        : t("load_failed", { defaultValue: "Unable to load IP rules." });
  } finally {
    if (sequence === requestSequence) loading.value = false;
  }
}

function runFilter() {
  clearFilterTimer();
  void loadRules();
}

function resetForm() {
  editingId.value = undefined;
  form.ip_address = "";
  form.action = "block";
}

function editRule(rule: ScreenedIpView) {
  editingId.value = rule.id;
  form.ip_address = rule.ip_address;
  form.action = rule.action;
}

async function saveRule() {
  if (!form.ip_address.trim() || busy.value) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    if (editingId.value) {
      await editScreenedIp(editingId.value, {
        ip_address: form.ip_address.trim(),
        action: form.action,
      });
    } else {
      await createScreenedIp({
        ip_address: form.ip_address.trim(),
        action: form.action,
      });
    }
    notice.value = t("saved", { defaultValue: "IP rule saved." });
    resetForm();
    await loadRules();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to save the IP rule." });
  } finally {
    busy.value = false;
  }
}

async function removeRule(rule: ScreenedIpView) {
  const confirmed = await confirmWithVarlet(
    t("delete_screened_ip_confirm", {
      range: rule.ip_address,
      defaultValue: `Delete the rule for ${rule.ip_address}?`,
    }),
    t("delete", { defaultValue: "Delete" }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await deleteScreenedIp(rule.id);
    if (editingId.value === rule.id) resetForm();
    notice.value = t("saved", { defaultValue: "IP rule deleted." });
    await loadRules();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to delete the IP rule." });
  } finally {
    busy.value = false;
  }
}

watch(filter, scheduleFilter);
onMounted(() => void loadRules());
onBeforeUnmount(() => {
  clearFilterTimer();
  requestSequence += 1;
});
</script>

