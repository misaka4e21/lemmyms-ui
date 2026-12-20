<template>
  <div class="installation-admin-page page-shell page-shell--wide">
    <header class="installation-admin-header">
      <div class="installation-admin-header__identity">
        <p class="type-overline installation-admin-header__eyebrow">
          LemmyMultisite
        </p>
        <h1 id="page-title" tabindex="-1" class="type-headline">
          {{
            t("installation_administration", {
              defaultValue: "Deployment administration",
            })
          }}
        </h1>
      </div>
      <div class="installation-admin-header__account">
        <span class="installation-admin-account-name">{{
          admin?.username ??
          t("installation_administrator", {
            defaultValue: "Deployment administrator",
          })
        }}</span>
        <var-button
          type="default"
          size="small"
          :disabled="signingOut"
          @click="openPasswordDialog"
        >
          {{ t("change_password") }}
        </var-button>
        <var-button
          type="default"
          size="small"
          :disabled="signingOut"
          @click="signOut"
        >
          {{
            signingOut ? t("loading") : t("logout", { defaultValue: "Log out" })
          }}
        </var-button>
      </div>
    </header>

    <p v-if="actionError" class="installation-error" role="alert">
      {{ actionError }}
    </p>

    <var-tabs
      :active="activeTab"
      class="installation-admin-tabs"
      scrollable="auto"
      :aria-label="
        t('installation_sections', {
          defaultValue: 'Deployment administration sections',
        })
      "
      @update:active="selectTab"
    >
      <var-tab
        v-for="tab in tabs"
        :key="tab.name"
        :name="tab.name"
        :data-tab="tab.name"
      >
        {{ t(tab.labelKey, { defaultValue: tab.fallback }) }}
      </var-tab>
    </var-tabs>

    <div class="installation-tab-content">
      <InstallationSitesPanel v-if="activeTab === 'sites'" />
      <InstallationAdminsPanel
        v-else-if="activeTab === 'admins'"
        :current-admin-id="admin?.id"
      />
      <InstallationSettingsPanel v-else-if="activeTab === 'settings'" />
      <InstallationDenylistPanel v-else-if="activeTab === 'denylist'" />
      <InstallationMediaPanel v-else-if="activeTab === 'media'" />
      <InstallationAuditPanel v-else-if="activeTab === 'audit'" />
    </div>

    <var-dialog
      v-model:show="passwordDialog"
      :title="
        t('installation_change_password', {
          defaultValue: 'Change deployment administrator password',
        })
      "
      :confirm-button="false"
      :cancel-button="false"
      :close-on-click-overlay="!passwordBusy"
      :close-on-key-escape="!passwordBusy"
    >
      <form class="installation-password-form" @submit.prevent="submitPassword">
        <LocalizedTextField
          v-model="passwordForm.current_password"
          type="password"
          label-key="old_password"
          autocomplete="current-password"
        />
        <LocalizedTextField
          v-model="passwordForm.new_password"
          type="password"
          label-key="new_password"
          autocomplete="new-password"
        />
        <LocalizedTextField
          v-model="passwordForm.new_password_verify"
          type="password"
          label-key="verify_password"
          autocomplete="new-password"
        />
        <p v-if="passwordError" class="installation-error" role="alert">
          {{ passwordError }}
        </p>
        <div class="installation-actions">
          <var-button
            type="primary"
            native-type="submit"
            :disabled="passwordBusy || !passwordComplete"
          >
            {{
              passwordBusy
                ? t("loading")
                : t("change_password")
            }}
          </var-button>
          <var-button
            type="default"
            native-type="button"
            :disabled="passwordBusy"
            @click="closePasswordDialog"
          >
            {{ t("cancel") }}
          </var-button>
        </div>
      </form>
    </var-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import LocalizedTextField from "../components/LocalizedTextField.vue";
import InstallationAdminsPanel from "../components/installation/InstallationAdminsPanel.vue";
import InstallationAuditPanel from "../components/installation/InstallationAuditPanel.vue";
import InstallationDenylistPanel from "../components/installation/InstallationDenylistPanel.vue";
import InstallationMediaPanel from "../components/installation/InstallationMediaPanel.vue";
import InstallationSettingsPanel from "../components/installation/InstallationSettingsPanel.vue";
import InstallationSitesPanel from "../components/installation/InstallationSitesPanel.vue";
import { useLocalization } from "../composables/useLocalization";
import {
  changeInstallationAdminPasswordSession,
  installationAdmin,
  logoutInstallationAdminSession,
} from "../services/installationAdminSession";
import "../components/installation/installation-admin.css";

type InstallationTab =
  | "sites"
  | "admins"
  | "settings"
  | "denylist"
  | "media"
  | "audit";

const tabs: Array<{
  name: InstallationTab;
  labelKey: string;
  fallback: string;
}> = [
  { name: "sites", labelKey: "sites", fallback: "Sites" },
  { name: "admins", labelKey: "admins", fallback: "Administrators" },
  { name: "settings", labelKey: "settings", fallback: "Settings" },
  {
    name: "denylist",
    labelKey: "installation_instance_denylist",
    fallback: "Instance denylist",
  },
  {
    name: "media",
    labelKey: "installation_media_cleanup",
    fallback: "Media cleanup",
  },
  { name: "audit", labelKey: "audit_log", fallback: "Audit log" },
];

const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const admin = installationAdmin;

function normalizeTab(value: unknown): InstallationTab {
  return typeof value === "string" &&
    tabs.some(tab => tab.name === value)
    ? (value as InstallationTab)
    : "sites";
}

const activeTab = ref<InstallationTab>(normalizeTab(route.query.tab));
watch(
  () => route.query.tab,
  tab => {
    activeTab.value = normalizeTab(tab);
  },
);

function selectTab(value: string | number | boolean) {
  const tab = normalizeTab(value);
  if (tab === activeTab.value) return;
  activeTab.value = tab;
  void router.push({
    path: route.path,
    query: { ...route.query, tab },
  });
}

const signingOut = ref(false);
const actionError = ref("");

function errorMessage(cause: unknown, fallback: string) {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

async function signOut() {
  if (signingOut.value) return;
  signingOut.value = true;
  actionError.value = "";
  try {
    await logoutInstallationAdminSession();
    await router.replace({
      name: "installation-login",
      query: { notice: "logout" },
    });
  } catch (cause) {
    actionError.value = errorMessage(
      cause,
      t("installation_sign_out_failed", {
        defaultValue: "Unable to sign out. Please try again.",
      }),
    );
  } finally {
    signingOut.value = false;
  }
}

const passwordDialog = ref(false);
const passwordBusy = ref(false);
const passwordError = ref("");
const passwordForm = reactive({
  current_password: "",
  new_password: "",
  new_password_verify: "",
});
const passwordComplete = computed(
  () =>
    Boolean(passwordForm.current_password) &&
    Boolean(passwordForm.new_password) &&
    Boolean(passwordForm.new_password_verify),
);

function clearPasswordForm() {
  passwordForm.current_password = "";
  passwordForm.new_password = "";
  passwordForm.new_password_verify = "";
  passwordError.value = "";
}

function openPasswordDialog() {
  clearPasswordForm();
  passwordDialog.value = true;
}

function closePasswordDialog() {
  if (passwordBusy.value) return;
  passwordDialog.value = false;
  clearPasswordForm();
}

async function submitPassword() {
  if (passwordBusy.value || !passwordComplete.value) return;
  passwordBusy.value = true;
  passwordError.value = "";
  try {
    await changeInstallationAdminPasswordSession({ ...passwordForm });
    passwordDialog.value = false;
    clearPasswordForm();
    await router.replace({
      name: "installation-login",
      query: { notice: "password" },
    });
  } catch (cause) {
    passwordError.value = errorMessage(
      cause,
      t("installation_password_change_failed", {
        defaultValue: "Unable to change the password.",
      }),
    );
  } finally {
    passwordBusy.value = false;
  }
}
</script>
