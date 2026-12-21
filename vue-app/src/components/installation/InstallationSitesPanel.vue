<template>
  <section
    class="installation-panel"
    aria-labelledby="installation-sites-heading"
  >
    <SpacedVarCard class="installation-card">
      <template #title>
        <div class="installation-card-header">
          <h2 id="installation-sites-heading" class="type-title">
            {{ t("sites", { defaultValue: "Sites" }) }}
          </h2>
          <var-button
            type="default"
            size="small"
            :disabled="loading || busy"
            @click="loadSites"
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
        {{ t("loading_sites", { defaultValue: "Loading sites…" }) }}
      </p>
      <ul v-else-if="sites.length" class="installation-list">
        <li
          v-for="site in sites"
          :key="site.id"
          class="installation-list-item"
          :data-site-id="site.id"
        >
          <div class="installation-item-main">
            <strong>{{ site.hostname }}</strong>
            <span>{{ site.site_name }}</span>
            <div class="installation-meta">
              <span
                class="installation-status"
                :class="
                  site.status === 'active'
                    ? 'installation-status--active'
                    : 'installation-status--danger'
                "
              >
                {{
                  site.status === "active"
                    ? t("installation_site_active", {
                        defaultValue: "Active",
                      })
                    : t("disabled", { defaultValue: "Disabled" })
                }}
              </span>
              <span>
                {{
                  t("installation_site_users", {
                    value: site.local_users,
                    defaultValue: `Users: ${site.local_users}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_site_posts", {
                    value: site.local_posts,
                    defaultValue: `Posts: ${site.local_posts}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_site_comments", {
                    value: site.local_comments,
                    defaultValue: `Comments: ${site.local_comments}`,
                  })
                }}
              </span>
              <span>
                {{
                  t("installation_site_communities", {
                    value: site.local_communities,
                    defaultValue: `Communities: ${site.local_communities}`,
                  })
                }}
              </span>
              <span>
                {{
                  site.federation_enabled
                    ? t("installation_federation_enabled", {
                        defaultValue: "Federation enabled",
                      })
                    : t("installation_federation_disabled", {
                        defaultValue: "Federation disabled",
                      })
                }}
              </span>
              <span>{{ registrationLabel(site.registration_mode) }}</span>
              <span>
                {{
                  site.smtp_configured
                    ? t("installation_smtp_configured", {
                        defaultValue: "SMTP configured",
                      })
                    : t("installation_smtp_unconfigured", {
                        defaultValue: "SMTP not configured",
                      })
                }}
              </span>
            </div>
          </div>
          <div class="installation-item-actions">
            <var-button
              type="default"
              size="small"
              :disabled="busy || loading"
              @click="selectSite(site)"
            >
              {{ t("installation_site_details", { defaultValue: "Details" }) }}
            </var-button>
            <var-button
              v-if="site.status === 'active'"
              type="default"
              size="small"
              :disabled="busy"
              @click="toggleSite(site, false)"
            >
              {{ t("disable", { defaultValue: "Disable" }) }}
            </var-button>
            <var-button
              v-else
              type="primary"
              size="small"
              :disabled="busy"
              @click="toggleSite(site, true)"
            >
              {{ t("enable", { defaultValue: "Enable" }) }}
            </var-button>
          </div>
        </li>
      </ul>
      <p v-else-if="hasLoaded" class="installation-empty">
        {{ t("installation_no_sites", { defaultValue: "No local sites." }) }}
      </p>
    </SpacedVarCard>

    <SpacedVarCard v-if="selectedSite" class="installation-card installation-site-detail">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_site_detail", {
              hostname: selectedSite.hostname,
              defaultValue: `Site details: ${selectedSite.hostname}`,
            })
          }}
        </h2>
      </template>

      <dl class="installation-detail-grid">
        <div>
          <dt>{{ t("hostname", { defaultValue: "Hostname" }) }}</dt>
          <dd>{{ selectedSite.hostname }}</dd>
        </div>
        <div>
          <dt>{{ t("site_name", { defaultValue: "Site name" }) }}</dt>
          <dd>{{ selectedSite.site_name }}</dd>
        </div>
        <div>
          <dt>{{ t("status", { defaultValue: "Status" }) }}</dt>
          <dd>
            {{
              selectedSite.status === "active"
                ? t("installation_site_active", { defaultValue: "Active" })
                : t("disabled", { defaultValue: "Disabled" })
            }}
          </dd>
        </div>
        <div>
          <dt>{{ t("published", { defaultValue: "Created" }) }}</dt>
          <dd>{{ formatDateTime(selectedSite.published_at) }}</dd>
        </div>
        <div>
          <dt>{{ t("registration_mode", { defaultValue: "Registration" }) }}</dt>
          <dd>{{ registrationLabel(selectedSite.registration_mode) }}</dd>
        </div>
        <div>
          <dt>{{ t("federation", { defaultValue: "Federation" }) }}</dt>
          <dd>
            {{
              selectedSite.federation_enabled
                ? t("installation_federation_enabled", {
                    defaultValue: "Federation enabled",
                  })
                : t("installation_federation_disabled", {
                    defaultValue: "Federation disabled",
                  })
            }}
          </dd>
        </div>
        <div>
          <dt>{{ t("installation_smtp", { defaultValue: "Site SMTP" }) }}</dt>
          <dd>
            {{
              selectedSite.smtp_configured
                ? t("installation_smtp_configured", {
                    defaultValue: "SMTP configured",
                  })
                : t("installation_smtp_unconfigured", {
                    defaultValue: "SMTP not configured",
                  })
            }}
          </dd>
        </div>
        <div v-if="selectedSite.smtp_from_address">
          <dt>{{ t("installation_smtp_sender", { defaultValue: "SMTP sender" }) }}</dt>
          <dd>{{ selectedSite.smtp_from_address }}</dd>
        </div>
      </dl>

      <form
        class="installation-inline-form installation-hostname-form"
        @submit.prevent="saveHostname"
      >
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("installation_new_hostname", { defaultValue: "New hostname" }) }}
          </span>
          <var-input
            v-model="hostnameDraft"
            :hint="false"
            autocomplete="off"
            :aria-label="
              t('installation_new_hostname', { defaultValue: 'New hostname' })
            "
          />
        </label>
        <var-button
          type="primary"
          native-type="submit"
          :disabled="busy || !hostnameDraft.trim()"
        >
          {{
            t("installation_save_hostname", {
              defaultValue: "Save hostname",
            })
          }}
        </var-button>
      </form>

      <div class="installation-site-smtp">
        <h3>
          {{
            t("installation_site_smtp_settings", {
              defaultValue: "Site SMTP settings",
            })
          }}
        </h3>
        <form
          class="installation-inline-form installation-site-smtp-connection-form"
          @submit.prevent="saveSiteConnection"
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
              v-model="siteConnectionDraft"
              type="password"
              :hint="false"
              :disabled="busy"
              autocomplete="new-password"
              :placeholder="
                t('installation_smtp_connection_placeholder', {
                  defaultValue: smtpConnectionPlaceholder,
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
            :disabled="busy || !siteConnectionDraft.trim()"
          >
            {{
              t("installation_set_site_smtp_connection", {
                defaultValue: "Set connection",
              })
            }}
          </var-button>
          <var-button
            type="default"
            native-type="button"
            :disabled="busy || !hasSiteConnection"
            @click="clearSiteConnection"
          >
            {{
              t("installation_clear_site_smtp_connection", {
                defaultValue: "Clear site connection",
              })
            }}
          </var-button>
        </form>

        <form
          class="installation-inline-form installation-site-smtp-sender-form"
          @submit.prevent="saveSiteSender"
        >
          <label class="installation-field">
            <span class="installation-field__label">
              {{
                t("installation_smtp_sender", { defaultValue: "SMTP sender" })
              }}
            </span>
            <var-input
              v-model="siteSenderDraft"
              type="email"
              :hint="false"
              :disabled="busy"
              autocomplete="off"
              :aria-label="
                t('installation_smtp_sender', { defaultValue: 'SMTP sender' })
              "
            />
          </label>
          <var-button
            type="primary"
            native-type="submit"
            :disabled="busy || !siteSenderChanged"
          >
            {{
              t("installation_set_site_smtp_sender", {
                defaultValue: "Save sender",
              })
            }}
          </var-button>
          <var-button
            type="default"
            native-type="button"
            :disabled="busy || !hasSiteSender"
            @click="clearSiteSender"
          >
            {{
              t("installation_clear_site_smtp_sender", {
                defaultValue: "Clear site sender",
              })
            }}
          </var-button>
        </form>

        <p v-if="!hasSiteSender" class="installation-hint">
          {{
            t("installation_site_smtp_sender_inherited", {
              defaultValue: "This site inherits the installation SMTP sender.",
            })
          }}
        </p>
      </div>

      <div class="installation-actions">
        <var-button
          type="danger"
          size="small"
          :disabled="busy"
          @click="removeSelected"
        >
          {{ t("installation_remove_site", { defaultValue: "Remove site" }) }}
        </var-button>
      </div>
    </SpacedVarCard>

    <SpacedVarCard class="installation-card">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_create_site", { defaultValue: "Create site" })
          }}
        </h2>
      </template>
      <form
        class="installation-form-grid installation-site-create-form"
        @submit.prevent="createSite"
      >
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("hostname", { defaultValue: "Hostname" }) }} *
          </span>
          <var-input
            v-model="createForm.hostname"
            :hint="false"
            autocomplete="off"
            :aria-label="t('hostname', { defaultValue: 'Hostname' })"
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{ t("site_name", { defaultValue: "Site name" }) }} *
          </span>
          <var-input
            v-model="createForm.site_name"
            :hint="false"
            autocomplete="off"
            :aria-label="t('site_name', { defaultValue: 'Site name' })"
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{
              t("installation_admin_username", {
                defaultValue: "Initial administrator username",
              })
            }}
            *
          </span>
          <var-input
            v-model="createForm.admin_username"
            :hint="false"
            autocomplete="off"
            :aria-label="
              t('installation_admin_username', {
                defaultValue: 'Initial administrator username',
              })
            "
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{
              t("installation_admin_password", {
                defaultValue: "Initial administrator password",
              })
            }}
            *
          </span>
          <var-input
            v-model="createForm.admin_password"
            type="password"
            :hint="false"
            autocomplete="new-password"
            :aria-label="
              t('installation_admin_password', {
                defaultValue: 'Initial administrator password',
              })
            "
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{
              t("installation_admin_email", {
                defaultValue: "Initial administrator email",
              })
            }}
          </span>
          <var-input
            v-model="createForm.admin_email"
            type="email"
            :hint="false"
            autocomplete="off"
            :aria-label="
              t('installation_admin_email', {
                defaultValue: 'Initial administrator email',
              })
            "
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{
              t("installation_smtp_connection", {
                defaultValue: "SMTP connection (optional)",
              })
            }}
          </span>
          <var-input
            v-model="createForm.smtp_connection"
            type="password"
            :hint="false"
            autocomplete="new-password"
            :aria-label="
              t('installation_smtp_connection', {
                defaultValue: 'SMTP connection (optional)',
              })
            "
          />
        </label>
        <label class="installation-field">
          <span class="installation-field__label">
            {{
              t("installation_smtp_sender", {
                defaultValue: "SMTP sender",
              })
            }}
          </span>
          <var-input
            v-model="createForm.smtp_from_address"
            type="email"
            :hint="false"
            autocomplete="off"
            :aria-label="
              t('installation_smtp_sender', { defaultValue: 'SMTP sender' })
            "
          />
        </label>
        <div class="installation-actions">
          <var-button
            type="primary"
            native-type="submit"
            :disabled="busy || !canCreate"
          >
            {{
              t("installation_create_site", { defaultValue: "Create site" })
            }}
          </var-button>
        </div>
      </form>
    </SpacedVarCard>

    <SpacedVarCard class="installation-card installation-removed-sites">
      <template #title>
        <h2 class="type-title">
          {{
            t("installation_removed_hostnames", {
              defaultValue: "Removed hostnames",
            })
          }}
        </h2>
      </template>
      <ul v-if="removedSites.length" class="installation-list">
        <li
          v-for="entry in removedSites"
          :key="entry.hostname"
          class="installation-list-item"
        >
          <div class="installation-item-main">
            <strong>{{ entry.hostname }}</strong>
            <span class="installation-meta">
              {{
                t("installation_removed_at", {
                  date: formatDateTime(entry.removed_at),
                  defaultValue: `Removed: ${formatDateTime(entry.removed_at)}`,
                })
              }}
            </span>
          </div>
        </li>
      </ul>
      <p v-else-if="hasLoaded" class="installation-empty">
        {{
          t("installation_no_removed_hostnames", {
            defaultValue: "No removed hostnames.",
          })
        }}
      </p>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";

import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  changeInstallationSiteHostname,
  createInstallationSite,
  disableInstallationSite,
  enableInstallationSite,
  getInstallationSite,
  listInstallationSites,
  listRemovedInstallationSites,
  removeInstallationSite,
  updateInstallationSiteEmail,
  type InstallationCreateSite,
  type InstallationRemovedSiteView,
  type InstallationSiteEmailUpdate,
  type InstallationSiteView,
} from "../../services/installationAdmin";

const { formatDateTime, t } = useLocalization();
const smtpConnectionPlaceholder = "smtps://user:password@smtp.example:465";
const sites = ref<InstallationSiteView[]>([]);
const removedSites = ref<InstallationRemovedSiteView[]>([]);
const selectedSite = ref<InstallationSiteView>();
const hostnameDraft = ref("");
const siteConnectionDraft = ref("");
const siteSenderDraft = ref("");
const loading = ref(false);
const busy = ref(false);
const hasLoaded = ref(false);
const error = ref("");
const notice = ref("");
const createForm = reactive({
  hostname: "",
  site_name: "",
  admin_username: "",
  admin_password: "",
  admin_email: "",
  smtp_connection: "",
  smtp_from_address: "",
});
let loadSequence = 0;
let detailSequence = 0;

const canCreate = computed(
  () =>
    Boolean(createForm.hostname.trim()) &&
    Boolean(createForm.site_name.trim()) &&
    Boolean(createForm.admin_username.trim()) &&
    Boolean(createForm.admin_password),
);

const siteSenderChanged = computed(() => {
  if (!selectedSite.value) return false;
  const next = siteSenderDraft.value.trim();
  return Boolean(next) && next !== (selectedSite.value.smtp_from_address ?? "");
});

const hasSiteConnection = computed(() =>
  Boolean(selectedSite.value?.smtp_configured),
);

const hasSiteSender = computed(() =>
  Boolean(selectedSite.value?.smtp_from_address),
);

function failureMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

function registrationLabel(mode: InstallationSiteView["registration_mode"]) {
  const labels: Record<string, string> = {
    open: "Open",
    require_application: "Requires application",
    require_invitation: "Invitation only",
    closed: "Closed",
  };
  return t(`registration_mode_${mode}`, {
    defaultValue: labels[mode] ?? mode,
  });
}

function updateSite(updated: InstallationSiteView) {
  sites.value = sites.value.map(site =>
    site.id === updated.id ? updated : site,
  );
  if (selectedSite.value?.id === updated.id) selectedSite.value = updated;
}

function applySelectedSite(site: InstallationSiteView) {
  selectedSite.value = site;
  hostnameDraft.value = site.hostname;
  siteConnectionDraft.value = "";
  siteSenderDraft.value = site.smtp_from_address ?? "";
  updateSite(site);
}

function applySiteEmailUpdate(updated: InstallationSiteView) {
  selectedSite.value = updated;
  siteConnectionDraft.value = "";
  siteSenderDraft.value = updated.smtp_from_address ?? "";
  updateSite(updated);
}

async function loadSites() {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = "";
  try {
    const [siteList, tombstones] = await Promise.all([
      listInstallationSites(),
      listRemovedInstallationSites(),
    ]);
    if (sequence !== loadSequence) return;
    if (!Array.isArray(siteList) || !Array.isArray(tombstones)) {
      throw new Error(
        t("installation_invalid_site_list", {
          defaultValue: "The backend returned an invalid site list.",
        }),
      );
    }
    sites.value = siteList;
    removedSites.value = tombstones;
    if (selectedSite.value) {
      selectedSite.value =
        siteList.find(site => site.id === selectedSite.value?.id) ??
        selectedSite.value;
    }
    hasLoaded.value = true;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_sites_load_failed", {
        defaultValue: "Unable to load local sites.",
      }),
    );
  } finally {
    if (sequence === loadSequence) loading.value = false;
  }
}

async function selectSite(site: InstallationSiteView) {
  if (busy.value) return;
  const sequence = ++detailSequence;
  busy.value = true;
  error.value = "";
  try {
    const detail = await getInstallationSite(site.id);
    if (sequence !== detailSequence) return;
    applySelectedSite(detail);
  } catch (cause) {
    if (sequence !== detailSequence) return;
    error.value = failureMessage(
      cause,
      t("installation_site_load_failed", {
        defaultValue: "Unable to load the site.",
      }),
    );
  } finally {
    if (sequence === detailSequence) busy.value = false;
  }
}

async function createSite() {
  if (busy.value || !canCreate.value) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  const request: InstallationCreateSite = {
    hostname: createForm.hostname.trim(),
    site_name: createForm.site_name.trim(),
    admin_username: createForm.admin_username.trim(),
    admin_password: createForm.admin_password,
  };
  if (createForm.admin_email.trim())
    request.admin_email = createForm.admin_email.trim();
  if (createForm.smtp_connection.trim())
    request.smtp_connection = createForm.smtp_connection.trim();
  if (createForm.smtp_from_address.trim())
    request.smtp_from_address = createForm.smtp_from_address.trim();
  try {
    await createInstallationSite(request);
    notice.value = t("installation_site_created", {
      defaultValue: "Site created.",
    });
    createForm.hostname = "";
    createForm.site_name = "";
    createForm.admin_username = "";
    createForm.admin_password = "";
    createForm.admin_email = "";
    createForm.smtp_connection = "";
    createForm.smtp_from_address = "";
    await loadSites();
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_site_create_failed", {
        defaultValue: "Unable to create the site.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

async function toggleSite(site: InstallationSiteView, enable: boolean) {
  if (busy.value) return;
  if (!enable) {
    const confirmed = await confirmWithVarlet(
      t("installation_disable_site_confirm", {
        hostname: site.hostname,
        defaultValue: `Disable ${site.hostname}? It will stop serving requests and federation work.`,
      }),
      t("disable", { defaultValue: "Disable" }),
      t("cancel"),
    );
    if (!confirmed) return;
  }
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const updated = enable
      ? await enableInstallationSite(site.id)
      : await disableInstallationSite(site.id);
    updateSite(updated);
    notice.value = enable
      ? t("installation_site_enabled", { defaultValue: "Site enabled." })
      : t("installation_site_disabled", { defaultValue: "Site disabled." });
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_site_update_failed", {
        defaultValue: "Unable to update the site status.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

async function saveHostname() {
  if (busy.value || !selectedSite.value || !hostnameDraft.value.trim()) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const updated = await changeInstallationSiteHostname(selectedSite.value.id, {
      hostname: hostnameDraft.value.trim(),
    });
    selectedSite.value = updated;
    hostnameDraft.value = updated.hostname;
    updateSite(updated);
    notice.value = t("installation_hostname_saved", {
      defaultValue: "Hostname updated.",
    });
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_hostname_failed", {
        defaultValue: "Unable to update the hostname.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

async function updateSiteEmail(
  request: InstallationSiteEmailUpdate,
  successMessage: string,
) {
  if (busy.value || !selectedSite.value) return false;
  const siteId = selectedSite.value.id;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const updated = await updateInstallationSiteEmail(siteId, request);
    if (selectedSite.value?.id !== siteId) return false;
    applySiteEmailUpdate(updated);
    notice.value = successMessage;
    return true;
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_site_smtp_update_failed", {
        defaultValue: "Unable to update site SMTP settings.",
      }),
    );
    return false;
  } finally {
    busy.value = false;
  }
}

async function saveSiteConnection() {
  const connection = siteConnectionDraft.value.trim();
  if (busy.value || !selectedSite.value || !connection) return;
  await updateSiteEmail(
    { smtp_connection: connection },
    t("installation_site_smtp_connection_saved", {
      defaultValue: "Site SMTP connection updated.",
    }),
  );
}

async function clearSiteConnection() {
  if (busy.value || !selectedSite.value?.smtp_configured) return;
  await updateSiteEmail(
    { smtp_connection: null },
    t("installation_site_smtp_connection_cleared", {
      defaultValue: "Site SMTP connection cleared.",
    }),
  );
}

async function saveSiteSender() {
  if (busy.value || !selectedSite.value || !siteSenderChanged.value) return;
  await updateSiteEmail(
    { smtp_from_address: siteSenderDraft.value.trim() },
    t("installation_site_smtp_sender_saved", {
      defaultValue: "Site SMTP sender updated.",
    }),
  );
}

async function clearSiteSender() {
  if (busy.value || !selectedSite.value?.smtp_from_address) return;
  await updateSiteEmail(
    { smtp_from_address: null },
    t("installation_site_smtp_sender_cleared", {
      defaultValue: "Site SMTP sender cleared.",
    }),
  );
}

async function removeSelected() {
  if (busy.value || !selectedSite.value) return;
  const site = selectedSite.value;
  const confirmed = await confirmWithVarlet(
    t("installation_remove_site_confirm", {
      hostname: site.hostname,
      defaultValue: `Remove ${site.hostname}? Its site data will be deleted and the hostname will stay reserved.`,
    }),
    t("installation_remove_site", { defaultValue: "Remove site" }),
    t("cancel"),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await removeInstallationSite(site.id);
    sites.value = sites.value.filter(item => item.id !== site.id);
    selectedSite.value = undefined;
    hostnameDraft.value = "";
    siteConnectionDraft.value = "";
    siteSenderDraft.value = "";
    notice.value = t("installation_site_removed", {
      defaultValue: "Site removed.",
    });
    await loadSites();
  } catch (cause) {
    error.value = failureMessage(
      cause,
      t("installation_site_remove_failed", {
        defaultValue: "Unable to remove the site.",
      }),
    );
  } finally {
    busy.value = false;
  }
}

onMounted(() => void loadSites());
onBeforeUnmount(() => {
  loadSequence += 1;
  detailSequence += 1;
  siteConnectionDraft.value = "";
  siteSenderDraft.value = "";
});
</script>
