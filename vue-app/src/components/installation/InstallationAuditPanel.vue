<template>
  <section
    class="installation-panel"
    aria-labelledby="installation-audit-heading"
  >
    <SpacedVarCard class="installation-card">
      <template #title>
        <div class="installation-card-header">
          <h2 id="installation-audit-heading" class="type-title">
            {{ t("audit_log", { defaultValue: "Deployment audit log" }) }}
          </h2>
          <var-button
            type="default"
            size="small"
            :disabled="loading"
            @click="refresh"
          >
            {{ t("refresh", { defaultValue: "Refresh" }) }}
          </var-button>
        </div>
      </template>

      <p v-if="error" class="installation-error" role="alert">{{ error }}</p>
      <p v-if="loading && !hasLoaded" role="status">
        {{
          t("installation_loading_audit", {
            defaultValue: "Loading deployment audit log…",
          })
        }}
      </p>
      <p v-else-if="loading" role="status">{{ t("loading") }}</p>
      <ul v-if="entries.length" class="installation-list installation-audit-list">
        <li
          v-for="entry in entries"
          :key="entry.id"
          class="installation-list-item"
          :data-audit-id="entry.id"
        >
          <div class="installation-item-main">
            <strong>{{ entry.action }}</strong>
            <div class="installation-meta">
              <span>
                {{
                  t("installation_audit_actor", {
                    actor: entry.admin_username,
                    defaultValue: `Administrator: ${entry.admin_username}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_audit_target", {
                    target: auditTarget(entry.target_kind, entry.target_id),
                    defaultValue: `Target: ${auditTarget(entry.target_kind, entry.target_id)}`,
                  })
                }}
              </span>
              <span>{{ formatDateTime(entry.created_at) }}</span>
            </div>
            <pre class="installation-audit-details">{{ formatDetails(entry.details) }}</pre>
          </div>
        </li>
      </ul>
      <p v-else-if="hasLoaded" class="installation-empty">
        {{
          t("installation_no_audit_entries", {
            defaultValue: "No deployment audit entries.",
          })
        }}
      </p>
      <CursorPagination
        :previous="page?.prev_page"
        :next="page?.next_page"
        @change="loadAudit"
      />
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { PagedResponse } from "lemmy-js-client";

import CursorPagination from "../CursorPagination.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import {
  listInstallationAuditLog,
  type InstallationAuditLog,
} from "../../services/installationAdmin";

const { formatDateTime, t } = useLocalization();
const page = ref<PagedResponse<InstallationAuditLog>>();
const loading = ref(false);
const hasLoaded = ref(false);
const error = ref("");
const currentCursor = ref<string>();
let loadSequence = 0;

const entries = computed(() => page.value?.items ?? []);

function failureMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

function auditTarget(kind: string, id: string | null) {
  return id ? `${kind}: ${id}` : kind;
}

function formatDetails(details: unknown) {
  try {
    return JSON.stringify(details, null, 2) ?? "null";
  } catch {
    return String(details);
  }
}

async function loadAudit(cursor?: string) {
  const sequence = ++loadSequence;
  const append = Boolean(cursor && page.value?.next_page === cursor);
  loading.value = true;
  error.value = "";
  try {
    const result = await listInstallationAuditLog({
      page_cursor: cursor,
      limit: 20,
    });
    if (sequence !== loadSequence) return;
    if (!result || !Array.isArray(result.items)) {
      throw new Error(
        t("installation_invalid_audit_log", {
          defaultValue: "The backend returned an invalid audit log.",
        }),
      );
    }
    if (append && page.value) {
      page.value = {
        ...result,
        items: [...page.value.items, ...result.items],
        prev_page: result.prev_page ?? page.value.prev_page,
      };
    } else {
      page.value = result;
    }
    currentCursor.value = cursor;
    hasLoaded.value = true;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_audit_load_failed", {
        defaultValue: "Unable to load the deployment audit log.",
      }),
    );
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

function refresh() {
  void loadAudit(undefined);
}

onMounted(() => void loadAudit());
onBeforeUnmount(() => {
  loadSequence += 1;
});
</script>
