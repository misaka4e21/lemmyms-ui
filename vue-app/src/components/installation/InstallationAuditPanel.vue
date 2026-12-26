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
      <ul
        v-if="entries.length"
        class="installation-list installation-audit-list"
      >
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
            <pre class="installation-audit-details">{{
              formatDetails(entry.details)
            }}</pre>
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
        :previous="prevPage"
        :next="nextPage"
        :loading="loading"
        :error="error"
        @change="loadAudit"
        @retry="retry"
      />
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { onMounted } from "vue";

import { useCursorList } from "../../composables/useCursorList";
import CursorPagination from "../CursorPagination.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import {
  listInstallationAuditLog,
  type InstallationAuditLog,
} from "../../services/installationAdmin";

const { formatDateTime, t } = useLocalization();

const {
  items: entries,
  prevPage,
  nextPage,
  loading,
  error,
  hasLoaded,
  load,
  retry,
} = useCursorList<InstallationAuditLog>({
  fetchPage: async pageCursor => {
    const result = await listInstallationAuditLog({
      page_cursor: pageCursor,
      limit: 20,
    });
    if (!result || !Array.isArray(result.items)) {
      throw new Error(
        t("installation_invalid_audit_log", {
          defaultValue: "The backend returned an invalid audit log.",
        }),
      );
    }
    return result;
  },
  failureMessage: cause =>
    failureMessage(
      cause,
      t("installation_audit_load_failed", {
        defaultValue: "Unable to load the deployment audit log.",
      }),
    ),
  itemKey: entry => entry.id,
});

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

function loadAudit(cursor?: string) {
  const append = cursor !== undefined && nextPage.value === cursor;
  void load(cursor, { append });
}

function refresh() {
  loadAudit(undefined);
}

onMounted(() => loadAudit());
</script>
