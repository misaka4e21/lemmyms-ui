<template>
  <section
    class="installation-panel"
    aria-labelledby="installation-settings-heading"
  >
    <SpacedVarCard class="installation-card">
      <template #title>
        <div class="installation-card-header">
          <h2 id="installation-settings-heading" class="type-title">
            {{
              t("installation_deployment_settings", {
                defaultValue: "Deployment settings",
              })
            }}
          </h2>
          <var-button
            type="default"
            size="small"
            :disabled="loading || busy"
            @click="loadSettings"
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
          t("installation_loading_settings", {
            defaultValue: "Loading deployment settings…",
          })
        }}
      </p>
      <div v-else-if="settings" class="installation-panel">
        <dl class="installation-detail-grid">
          <div>
            <dt>
              {{
                t("installation_smtp_connection", {
                  defaultValue: "Installation SMTP connection",
                })
              }}
            </dt>
            <dd>
              <span
                class="installation-status"
                :class="
                  settings.email.smtp_connection_configured
                    ? 'installation-status--active'
                    : 'installation-status--warning'
                "
              >
                {{
                  settings.email.smtp_connection_configured
                    ? t("installation_configured", {
                        defaultValue: "Configured",
                      })
                    : t("installation_not_configured", {
                        defaultValue: "Not configured",
                      })
                }}
              </span>
              <span>
                {{
                  sourceLabel(settings.email.smtp_connection_source)
                }}
              </span>
            </dd>
          </div>
          <div>
            <dt>
              {{
                t("installation_fallback_sender", {
                  defaultValue: "Fallback sender",
                })
              }}
            </dt>
            <dd>
              <span>
                {{
                  settings.email.smtp_from_address ??
                  t("installation_not_configured", {
                    defaultValue: "Not configured",
                  })
                }}
              </span>
              <span>
                {{ sourceLabel(settings.email.smtp_from_address_source) }}
              </span>
            </dd>
          </div>
        </dl>

        <form
          class="installation-inline-form installation-email-connection-form"
          @submit.prevent="saveConnection"
        >
          <label class="installation-field">
            <span class="installation-field__label">
              {{
                t("installation_new_smtp_connection", {
                  defaultValue: "New SMTP connection",
                })
              }}
            </span>
            <var-input
              v-model="connectionInput"
              type="password"
              :hint="false"
              autocomplete="new-password"
              :placeholder="
                t('installation_smtp_connection_placeholder', {
                  defaultValue: 'smtps://user:password@smtp.example:465',
                })
              "
              :aria-label="
                t('installation_new_smtp_connection', {
                  defaultValue: 'New SMTP connection',
                })
              "
            />
          </label>
          <var-button
            type="primary"
            native-type="submit"
            :disabled="busy || !connectionInput.trim()"
          >
            {{
              t("installation_set_smtp_connection", {
                defaultValue: "Set connection",
              })
            }}
          </var-button>
          <var-button
            type="default"
            native-type="button"
            :disabled="
              busy || settings?.email.smtp_connection_source !== 'database'
            "
            @click="clearConnection"
          >
            {{
              t("installation_clear_smtp_connection", {
                defaultValue: "Clear database connection",
              })
            }}
          </var-button>
        </form>

        <form
          class="installation-inline-form installation-email-sender-form"
          @submit.prevent="saveSender"
        >
          <label class="installation-field">
            <span class="installation-field__label">
              {{
                t("installation_smtp_sender", {
                  defaultValue: "SMTP sender",
                })
              }}
            </span>
            <var-input
              v-model="senderInput"
              type="email"
              :hint="false"
              autocomplete="off"
              :aria-label="
                t('installation_smtp_sender', { defaultValue: 'SMTP sender' })
              "
            />
          </label>
          <var-button
            type="primary"
            native-type="submit"
            :disabled="busy || !senderChanged"
          >
            {{
              t("installation_set_smtp_sender", {
                defaultValue: "Set sender",
              })
            }}
          </var-button>
          <var-button
            type="default"
            native-type="button"
            :disabled="
              busy || settings?.email.smtp_from_address_source !== 'database'
            "
            @click="clearSender"
          >
            {{
              t("installation_clear_smtp_sender", {
                defaultValue: "Clear database sender",
              })
            }}
          </var-button>
        </form>
      </div>
    </SpacedVarCard>

    <SpacedVarCard v-if="settings" class="installation-card">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_site_email_overrides", {
              defaultValue: "Site email overrides",
            })
          }}
        </h2>
      </template>
      <ul
        v-if="settings.site_email_overrides.length"
        class="installation-list installation-site-email-overrides"
      >
        <li
          v-for="item in settings.site_email_overrides"
          :key="item.local_site_id"
          class="installation-list-item"
        >
          <div class="installation-item-main">
            <strong>{{ item.hostname }}</strong>
            <div class="installation-meta">
              <span
                class="installation-status"
                :class="
                  item.smtp_connection_configured
                    ? 'installation-status--active'
                    : 'installation-status--warning'
                "
              >
                {{
                  item.smtp_connection_configured
                    ? t("installation_smtp_configured", {
                        defaultValue: "SMTP configured",
                      })
                    : t("installation_smtp_unconfigured", {
                        defaultValue: "SMTP not configured",
                      })
                }}
              </span>
              <span v-if="item.smtp_from_address">
                {{ item.smtp_from_address }}
              </span>
            </div>
          </div>
        </li>
      </ul>
      <p v-else class="installation-empty">
        {{
          t("installation_no_site_email_overrides", {
            defaultValue: "No sites override installation email settings.",
          })
        }}
      </p>
    </SpacedVarCard>

    <SpacedVarCard v-if="settings" class="installation-card">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_startup_settings", {
              defaultValue: "Read-only startup settings",
            })
          }}
        </h2>
      </template>
      <dl class="installation-detail-grid installation-startup-settings">
        <div>
          <dt>{{ t("installation_bind_address", { defaultValue: "Bind address" }) }}</dt>
          <dd>{{ settings.startup.bind }}</dd>
        </div>
        <div>
          <dt>{{ t("installation_port", { defaultValue: "Port" }) }}</dt>
          <dd>{{ settings.startup.port }}</dd>
        </div>
        <div>
          <dt>{{ t("installation_tls", { defaultValue: "TLS" }) }}</dt>
          <dd>
            {{
              settings.startup.tls_enabled
                ? t("enabled", { defaultValue: "Enabled" })
                : t("disabled", { defaultValue: "Disabled" })
            }}
          </dd>
        </div>
        <div>
          <dt>{{ t("installation_pictrs", { defaultValue: "pict-rs" }) }}</dt>
          <dd>
            {{
              settings.startup.pictrs_configured
                ? t("installation_configured", { defaultValue: "Configured" })
                : t("installation_not_configured", {
                    defaultValue: "Not configured",
                  })
            }}
          </dd>
        </div>
        <div>
          <dt>{{ t("installation_object_storage", { defaultValue: "Object storage" }) }}</dt>
          <dd>
            {{
              settings.startup.s3_configured
                ? t("installation_configured", { defaultValue: "Configured" })
                : t("installation_not_configured", {
                    defaultValue: "Not configured",
                  })
            }}
          </dd>
        </div>
        <div>
          <dt>
            {{
              t("installation_worker_concurrency", {
                defaultValue: "Federation worker concurrency",
              })
            }}
          </dt>
          <dd>{{ settings.startup.federation_worker_concurrency }}</dd>
        </div>
        <div>
          <dt>{{ t("installation_json_logging", { defaultValue: "JSON logging" }) }}</dt>
          <dd>
            {{
              settings.startup.json_logging
                ? t("enabled", { defaultValue: "Enabled" })
                : t("disabled", { defaultValue: "Disabled" })
            }}
          </dd>
        </div>
      </dl>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import {
  getInstallationSettings,
  updateInstallationEmailSettings,
  type InstallationEmailSettingsUpdate,
  type InstallationSettingSource,
  type InstallationSettingsView,
} from "../../services/installationAdmin";

const { t } = useLocalization();
const settings = ref<InstallationSettingsView>();
const connectionInput = ref("");
const senderInput = ref("");
const loading = ref(false);
const busy = ref(false);
const hasLoaded = ref(false);
const error = ref("");
const notice = ref("");
let loadSequence = 0;

const senderChanged = computed(() => {
  if (!settings.value) return false;
  const next = senderInput.value.trim();
  return Boolean(next) && next !== (settings.value.email.smtp_from_address ?? "");
});

function failureMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

function sourceLabel(source: InstallationSettingSource) {
  const fallbacks: Record<InstallationSettingSource, string> = {
    site: "Site override",
    database: "Database override",
    config: "Configuration file",
    unset: "Not configured",
  };
  return t(`installation_setting_source_${source}`, {
    defaultValue: fallbacks[source],
  });
}

function applySettings(result: InstallationSettingsView) {
  settings.value = result;
  senderInput.value = result.email.smtp_from_address ?? "";
  hasLoaded.value = true;
}

async function loadSettings() {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = "";
  try {
    const result = await getInstallationSettings();
    if (sequence !== loadSequence) return;
    applySettings(result);
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_settings_load_failed", {
        defaultValue: "Unable to load deployment settings.",
      }),
    );
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

async function updateSettings(
  request: InstallationEmailSettingsUpdate,
  successMessage: string,
) {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await updateInstallationEmailSettings(request);
    applySettings(result);
    notice.value = successMessage;
    return true;
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_settings_update_failed", {
        defaultValue: "Unable to update deployment email settings.",
      }),
    );
    return false;
  } finally {
    busy.value = false;
  }
}

async function saveConnection() {
  if (busy.value || !connectionInput.value.trim()) return;
  const updated = await updateSettings(
    { smtp_connection: connectionInput.value.trim() },
    t("installation_smtp_connection_saved", {
      defaultValue: "Installation SMTP connection updated.",
    }),
  );
  if (updated) connectionInput.value = "";
}

async function clearConnection() {
  if (
    busy.value ||
    !settings.value ||
    settings.value.email.smtp_connection_source !== "database"
  ) {
    return;
  }
  const updated = await updateSettings(
    { smtp_connection: null },
    t("installation_smtp_connection_cleared", {
      defaultValue: "Database SMTP connection override cleared.",
    }),
  );
  if (updated) connectionInput.value = "";
}

async function saveSender() {
  if (busy.value || !senderChanged.value) return;
  await updateSettings(
    { smtp_from_address: senderInput.value.trim() },
    t("installation_smtp_sender_saved", {
      defaultValue: "Installation SMTP sender updated.",
    }),
  );
}

async function clearSender() {
  if (
    busy.value ||
    !settings.value ||
    settings.value.email.smtp_from_address_source !== "database"
  ) {
    return;
  }
  await updateSettings(
    { smtp_from_address: null },
    t("installation_smtp_sender_cleared", {
      defaultValue: "Database SMTP sender override cleared.",
    }),
  );
}

onMounted(() => void loadSettings());
onBeforeUnmount(() => {
  loadSequence += 1;
});
</script>
