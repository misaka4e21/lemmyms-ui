<template>
  <section
    class="installation-panel"
    aria-labelledby="installation-denylist-heading"
  >
    <SpacedVarCard class="installation-card">
      <template #title>
        <div class="installation-card-header">
          <h2 id="installation-denylist-heading" class="type-title">
            {{
              t("installation_instance_denylist", {
                defaultValue: "Global instance denylist",
              })
            }}
          </h2>
          <var-button
            type="default"
            size="small"
            :disabled="loading || busy"
            @click="loadEntries"
          >
            {{ t("refresh", { defaultValue: "Refresh" }) }}
          </var-button>
        </div>
      </template>

      <p v-if="error" class="installation-error" role="alert">{{ error }}</p>
      <p v-if="notice" class="installation-success" role="status">
        {{ notice }}
      </p>
      <p v-if="loading && !hasLoaded" role="status">
        {{
          t("installation_loading_denylist", {
            defaultValue: "Loading instance denylist…",
          })
        }}
      </p>
      <ul v-else-if="entries.length" class="installation-list">
        <li
          v-for="entry in entries"
          :key="entry.id"
          class="installation-list-item"
          :data-denylist-id="entry.id"
        >
          <div class="installation-item-main">
            <strong>{{ entry.domain }}</strong>
            <span>{{ entry.reason }}</span>
            <div class="installation-meta">
              <span
                v-if="entry.expired"
                class="installation-status installation-status--danger"
              >
                {{ t("expired", { defaultValue: "Expired" }) }}
              </span>
              <span>
                {{
                  entry.expires_at
                    ? t("installation_denylist_expires", {
                        date: formatDateTime(entry.expires_at),
                        defaultValue: `Expires: ${formatDateTime(entry.expires_at)}`,
                      })
                    : t("installation_denylist_never_expires", {
                        defaultValue: "Does not expire",
                      })
                }}
              </span>
              <span>
                {{
                  t("installation_denylist_creator", {
                    creator:
                      entry.created_by === null
                        ? t("unknown", { defaultValue: "Unknown" })
                        : `#${entry.created_by}`,
                    defaultValue:
                      entry.created_by === null
                        ? "Creator: Unknown"
                        : `Creator: #${entry.created_by}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_denylist_created_at", {
                    date: formatDateTime(entry.created_at),
                    defaultValue: `Created: ${formatDateTime(entry.created_at)}`,
                  })
                }}
              </span>
            </div>
          </div>
          <div class="installation-item-actions">
            <var-button
              type="danger"
              size="small"
              :disabled="busy"
              @click="deleteEntry(entry)"
            >
              {{ t("delete") }}
            </var-button>
          </div>
        </li>
      </ul>
      <p v-else-if="hasLoaded" class="installation-empty">
        {{
          t("installation_no_denylist_entries", {
            defaultValue: "No global instance denials.",
          })
        }}
      </p>
    </SpacedVarCard>

    <SpacedVarCard class="installation-card">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_add_denial", {
              defaultValue: "Add global instance denial",
            })
          }}
        </h2>
      </template>
      <form
        class="installation-form-grid installation-denylist-create-form"
        @submit.prevent="createEntry"
      >
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("domain", { defaultValue: "Domain" }) }} *
          </span>
          <var-input
            v-model="form.domain"
            :hint="false"
            autocomplete="off"
            :aria-label="t('domain', { defaultValue: 'Domain' })"
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("reason") }} *
          </span>
          <var-input
            v-model="form.reason"
            :hint="false"
            autocomplete="off"
            :aria-label="t('reason')"
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{
              t("installation_denylist_expiration", {
                defaultValue: "Expiration time (optional)",
              })
            }}
          </span>
          <var-date-input
            v-model="expiresAtMs"
            type="datetime"
            value-format="timestamp"
            :hint="false"
            clearable
            :aria-label="
              t('installation_denylist_expiration', {
                defaultValue: 'Expiration time (optional)',
              })
            "
          />
        </label>
        <div class="installation-actions">
          <var-button
            type="primary"
            native-type="submit"
            :disabled="busy || !form.domain.trim() || !form.reason.trim()"
          >
            {{
              t("installation_create_denial", {
                defaultValue: "Add denial",
              })
            }}
          </var-button>
        </div>
      </form>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from "vue";

import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  createInstallationDenylist,
  deleteInstallationDenylist,
  listInstallationDenylist,
  type InstallationDenylistCreate,
  type InstallationDenylistEntryView,
} from "../../services/installationAdmin";

const { formatDateTime, t } = useLocalization();
const entries = ref<InstallationDenylistEntryView[]>([]);
const loading = ref(false);
const busy = ref(false);
const hasLoaded = ref(false);
const error = ref("");
const notice = ref("");
const form = reactive({ domain: "", reason: "" });
const expiresAtMs = ref<number>();
let loadSequence = 0;

function failureMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

async function loadEntries() {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = "";
  try {
    const result = await listInstallationDenylist();
    if (sequence !== loadSequence) return;
    if (!Array.isArray(result)) {
      throw new Error(
        t("installation_invalid_denylist", {
          defaultValue: "The backend returned an invalid denylist.",
        }),
      );
    }
    entries.value = result;
    hasLoaded.value = true;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_denylist_load_failed", {
        defaultValue: "Unable to load the instance denylist.",
      }),
    );
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

async function createEntry() {
  if (busy.value || !form.domain.trim() || !form.reason.trim()) return;
  let expiresAt: number | undefined;
  if (expiresAtMs.value !== undefined) {
    if (!Number.isFinite(expiresAtMs.value) || expiresAtMs.value <= 0) {
      error.value = t("installation_invalid_expiration", {
        defaultValue: "Enter a valid expiration time.",
      });
      return;
    }
    expiresAt = Math.floor(expiresAtMs.value / 1000);
  }
  const request: InstallationDenylistCreate = {
    domain: form.domain.trim(),
    reason: form.reason.trim(),
    ...(expiresAt === undefined ? {} : { expires_at: expiresAt }),
  };
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await createInstallationDenylist(request);
    form.domain = "";
    form.reason = "";
    expiresAtMs.value = undefined;
    notice.value = t("installation_denial_created", {
      defaultValue: "Global instance denial added.",
    });
    await loadEntries();
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_denial_create_failed", {
        defaultValue: "Unable to add the instance denial.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

async function deleteEntry(entry: InstallationDenylistEntryView) {
  if (busy.value) return;
  const confirmed = await confirmWithVarlet(
    t("installation_denial_delete_confirm", {
      domain: entry.domain,
      defaultValue: `Remove the global denial for ${entry.domain}?`,
    }),
    t("delete"),
    t("cancel"),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await deleteInstallationDenylist(entry.id);
    notice.value = t("installation_denial_deleted", {
      defaultValue: "Global instance denial removed.",
    });
    await loadEntries();
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_denial_delete_failed", {
        defaultValue: "Unable to remove the instance denial.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

onMounted(() => void loadEntries());
onBeforeUnmount(() => {
  loadSequence += 1;
});
</script>
