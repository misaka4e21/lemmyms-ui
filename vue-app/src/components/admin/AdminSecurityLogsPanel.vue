<template>
  <SpacedVarCard id="security-logs" class="settings-card">
    <template #title>
      {{ t("security_log", { defaultValue: "Security log" }) }}
    </template>
    <form class="policy-form" @submit.prevent="runFilter">
      <label>
        {{ t("target_account_id", { defaultValue: "Target account ID" }) }}
        <var-input
          v-model="targetId"
          class="security-log-target"
          type="number"
          min="1"
          :aria-label="
            t('target_account_id', { defaultValue: 'Target account ID' })
          "
          :hint="false"
        />
      </label>
      <label>
        {{ t("action", { defaultValue: "Action" }) }}
        <var-select v-model="action" class="security-log-action">
          <template #selected>{{ selectedActionLabel }}</template>
          <var-option value="" :label="t('all', { defaultValue: 'All' })">
            {{ t("all", { defaultValue: "All" }) }}
          </var-option>
          <var-option
            v-for="kind in adminActionKinds"
            :key="kind"
            :value="kind"
            :label="actionLabel(kind)"
          >
            {{ actionLabel(kind) }}
          </var-option>
        </var-select>
      </label>
      <var-button type="primary" native-type="submit" :disabled="loading">
        {{ t("filter", { defaultValue: "Filter" }) }}
      </var-button>
    </form>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="loading && !page" role="status">
      {{ t("loading", { defaultValue: "Loading security actions…" }) }}
    </p>
    <ul v-else-if="logs.length" class="security-log-list">
      <li v-for="entry in logs" :key="entry.id" class="security-log-item">
        <div class="security-log-head">
          <strong>{{ entry.actor_name }}</strong>
          <span>{{ actionLabel(entry.action) }}</span>
        </div>
        <dl class="security-log-grid">
          <div>
            <dt>{{ t("target", { defaultValue: "Target" }) }}</dt>
            <dd>
              <RouterLink
                v-if="entry.target_person_id"
                :to="{
                  name: 'admin-user',
                  params: { person_id: entry.target_person_id },
                }"
              >
                {{ entry.target_name || unavailable }}
              </RouterLink>
              <template v-else>{{ unavailable }}</template>
            </dd>
          </div>
          <div>
            <dt>{{ t("reason", { defaultValue: "Reason" }) }}</dt>
            <dd>{{ entry.reason || unavailable }}</dd>
          </div>
          <div>
            <dt>{{ t("ip_address", { defaultValue: "IP address" }) }}</dt>
            <dd>{{ entry.ip_address || unavailable }}</dd>
          </div>
          <div>
            <dt>{{ t("time", { defaultValue: "Time" }) }}</dt>
            <dd>
              <time :datetime="entry.created_at">{{
                formatDateTime(entry.created_at)
              }}</time>
            </dd>
          </div>
        </dl>
      </li>
    </ul>
    <p v-else>{{ t("no_security_actions", { defaultValue: "No security actions." }) }}</p>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      @change="loadLogs"
    />
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { PagedResponse } from "lemmy-js-client";
import { RouterLink } from "vue-router";

import CursorPagination from "../CursorPagination.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import {
  adminActionKinds,
  adminActionLabelKey,
  listSecurityLogs,
  type AdminActionKind,
  type AdminActionLogView,
} from "../../services/adminSecurity";

const { formatDateTime, t } = useLocalization();
const page = ref<PagedResponse<AdminActionLogView>>();
const targetId = ref("");
const action = ref("");
const loading = ref(false);
const error = ref("");
let requestSequence = 0;

const logs = computed(() => page.value?.items ?? []);
const unavailable = computed(() =>
  t("unavailable", { defaultValue: "Unavailable" }),
);
const actionFallbacks: Record<AdminActionKind, string> = {
  logout_user: "Revoke sessions",
  disable_2fa: "Disable two-factor",
  create_screened_ip: "Create IP rule",
  update_screened_ip: "Update IP rule",
  delete_screened_ip: "Delete IP rule",
};

function actionLabel(kind: AdminActionKind) {
  return t(adminActionLabelKey(kind), {
    defaultValue: actionFallbacks[kind],
  });
}

const selectedActionLabel = computed(() =>
  action.value
    ? actionLabel(action.value as AdminActionKind)
    : t("all", { defaultValue: "All" }),
);

function runFilter() {
  void loadLogs(undefined);
}

async function loadLogs(cursor?: string) {
  const sequence = ++requestSequence;
  loading.value = true;
  error.value = "";
  const parsedTarget = Number(targetId.value);
  try {
    const result = await listSecurityLogs({
      target_person_id:
        Number.isFinite(parsedTarget) && parsedTarget > 0
          ? parsedTarget
          : undefined,
      action: action.value ? (action.value as AdminActionKind) : undefined,
      page_cursor: cursor,
      limit: 20,
    });
    if (sequence !== requestSequence) return;
    page.value = result;
  } catch (cause) {
    if (sequence !== requestSequence) return;
    error.value =
      cause instanceof Error
        ? cause.message
        : t("load_failed", {
            defaultValue: "Unable to load security actions.",
          });
  } finally {
    if (sequence === requestSequence) loading.value = false;
  }
}

onMounted(() => void loadLogs());
onBeforeUnmount(() => {
  requestSequence += 1;
});
</script>

