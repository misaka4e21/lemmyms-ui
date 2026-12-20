<template>
  <section
    class="installation-panel"
    aria-labelledby="installation-admins-heading"
  >
    <SpacedVarCard class="installation-card">
      <template #title>
        <div class="installation-card-header">
          <h2 id="installation-admins-heading" class="type-title">
            {{ t("admins", { defaultValue: "Administrators" }) }}
          </h2>
          <var-button
            type="default"
            size="small"
            :disabled="loading || busy"
            @click="loadAdmins"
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
          t("installation_loading_admins", {
            defaultValue: "Loading deployment administrators…",
          })
        }}
      </p>
      <ul v-else-if="admins.length" class="installation-list">
        <li
          v-for="account in admins"
          :key="account.id"
          class="installation-list-item"
          :data-admin-id="account.id"
        >
          <div class="installation-item-main">
            <strong>{{ account.username }}</strong>
            <span class="installation-meta">
              <span>
                {{
                  t("installation_admin_id", {
                    id: account.id,
                    defaultValue: `ID: ${account.id}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_admin_created_at", {
                    date: formatDateTime(account.created_at),
                    defaultValue: `Created: ${formatDateTime(account.created_at)}`,
                  })
                }}
              </span>
              <span
                v-if="isCurrent(account.id)"
                class="installation-status installation-status--active"
              >
                {{
                  t("installation_current_admin", {
                    defaultValue: "Current account",
                  })
                }}
              </span>
            </span>
          </div>
          <div class="installation-item-actions">
            <var-button
              type="danger"
              size="small"
              :disabled="busy || isCurrent(account.id)"
              @click="deleteAdmin(account)"
            >
              {{ t("delete") }}
            </var-button>
          </div>
        </li>
      </ul>
      <p v-else-if="hasLoaded" class="installation-empty">
        {{
          t("installation_no_admins", {
            defaultValue: "No deployment administrators.",
          })
        }}
      </p>
    </SpacedVarCard>

    <SpacedVarCard class="installation-card">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_create_admin", {
              defaultValue: "Create deployment administrator",
            })
          }}
        </h2>
      </template>
      <form
        class="installation-form-grid installation-admin-create-form"
        @submit.prevent="createAdmin"
      >
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("username") }} *
          </span>
          <var-input
            v-model="form.username"
            :hint="false"
            autocomplete="off"
            :aria-label="t('username')"
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("password") }} *
          </span>
          <var-input
            v-model="form.password"
            type="password"
            :hint="false"
            autocomplete="new-password"
            :aria-label="t('password')"
          />
        </label>
        <div class="installation-actions">
          <var-button
            type="primary"
            native-type="submit"
            :disabled="busy || !form.username.trim() || !form.password"
          >
            {{
              t("installation_create_admin", {
                defaultValue: "Create deployment administrator",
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
  createInstallationAdmin,
  deleteInstallationAdmin,
  listInstallationAdmins,
  type InstallationAdminView,
} from "../../services/installationAdmin";

const props = defineProps<{ currentAdminId?: number }>();
const { formatDateTime, t } = useLocalization();
const admins = ref<InstallationAdminView[]>([]);
const loading = ref(false);
const busy = ref(false);
const hasLoaded = ref(false);
const error = ref("");
const notice = ref("");
const form = reactive({ username: "", password: "" });
let loadSequence = 0;

function failureMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

function isCurrent(id: number) {
  return props.currentAdminId === id;
}

async function loadAdmins() {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = "";
  try {
    const result = await listInstallationAdmins();
    if (sequence !== loadSequence) return;
    if (!Array.isArray(result)) {
      throw new Error(
        t("installation_invalid_admin_list", {
          defaultValue: "The backend returned an invalid administrator list.",
        }),
      );
    }
    admins.value = result;
    hasLoaded.value = true;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_admins_load_failed", {
        defaultValue: "Unable to load deployment administrators.",
      }),
    );
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

async function createAdmin() {
  if (busy.value || !form.username.trim() || !form.password) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await createInstallationAdmin({
      username: form.username.trim(),
      password: form.password,
    });
    form.username = "";
    form.password = "";
    notice.value = t("installation_admin_created", {
      defaultValue: "Deployment administrator created.",
    });
    await loadAdmins();
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_admin_create_failed", {
        defaultValue: "Unable to create the deployment administrator.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

async function deleteAdmin(account: InstallationAdminView) {
  if (busy.value || isCurrent(account.id)) return;
  const confirmed = await confirmWithVarlet(
    t("installation_admin_delete_confirm", {
      username: account.username,
      defaultValue: `Delete deployment administrator ${account.username}?`,
    }),
    t("delete"),
    t("cancel"),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await deleteInstallationAdmin(account.id);
    notice.value = t("installation_admin_deleted", {
      defaultValue: "Deployment administrator deleted.",
    });
    await loadAdmins();
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_admin_delete_failed", {
        defaultValue: "Unable to delete the deployment administrator.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

onMounted(() => void loadAdmins());
onBeforeUnmount(() => {
  loadSequence += 1;
});
</script>
