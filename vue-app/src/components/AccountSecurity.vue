<template>
  <section class="security-grid">
    <SpacedVarCard>
      <template #title>{{
        t("authentication", { defaultValue: "Two-factor authentication" })
      }}</template>
      <p v-if="totpEnabled">
        {{
          t("totp_enabled", {
            defaultValue: "Two-factor authentication is enabled.",
          })
        }}
      </p>
      <p v-else>
        {{
          t("totp_disabled", {
            defaultValue: "Protect your account with an authenticator app.",
          })
        }}
      </p>
      <var-button
        v-if="!totpEnabled && !totpUrl"
        type="default"
        :disabled="busy"
        @click="generateTotp"
      >
        {{
          t("enable_totp", { defaultValue: "Set up two-factor authentication" })
        }}
      </var-button>
      <form
        v-if="totpUrl || totpEnabled"
        class="form"
        @submit.prevent="saveTotp"
      >
        <p v-if="totpUrl" class="hint">
          {{
            t("scan_qr_code", {
              defaultValue:
                "Add this account to your authenticator app, then enter its current code.",
            })
          }}
        </p>
        <a v-if="totpUrl" :href="totpUrl">{{
          t("open_authenticator", { defaultValue: "Open authenticator" })
        }}</a>
        <code v-if="totpUrl" class="secret">{{ totpUrl }}</code>
        <var-input
          v-model="totpCode"
          :hint="false"
          :placeholder="
            t('totp_2fa_token', { defaultValue: 'Authenticator code' })
          "
          autocomplete="one-time-code"
        />
        <var-button
          type="primary"
          native-type="submit"
          :disabled="busy || !totpCode.trim()"
        >
          {{
            totpEnabled
              ? t("disable_totp", {
                  defaultValue: "Disable two-factor authentication",
                })
              : t("confirm", { defaultValue: "Confirm" })
          }}
        </var-button>
      </form>
    </SpacedVarCard>
    <SpacedVarCard>
      <template #title>{{
        t("import_export", { defaultValue: "Account backup" })
      }}</template>
      <p>
        {{
          t("import_export_section_description", {
            defaultValue:
              "Export settings and personal lists to a JSON backup, or restore a backup.",
          })
        }}
      </p>
      <div class="form">
        <var-button type="default" :disabled="busy" @click="exportBackup">{{
          t("export", { defaultValue: "Export backup" })
        }}</var-button>
        <div class="file-picker">
          <span>{{ t("import", { defaultValue: "Import backup" }) }}</span>
          <var-uploader
            accept="application/json,.json"
            :maxlength="1"
            hide-list
            :disabled="busy"
            @update:model-value="importBackup"
          />
        </div>
      </div>
    </SpacedVarCard>
    <SpacedVarCard>
      <template #title>{{
        t("delete_account", { defaultValue: "Delete account" })
      }}</template>
      <p class="danger-copy">
        {{
          t("delete_account_warning", {
            defaultValue: "This action cannot be undone.",
          })
        }}
      </p>
      <form class="form" @submit.prevent="deleteAccount">
        <var-input
          v-model="deletePassword"
          type="password"
          :hint="false"
          :placeholder="t('password')"
          autocomplete="current-password"
        />
        <label class="toggle"
          ><var-checkbox v-model="deleteContent" />{{
            t("delete_content", {
              defaultValue: "Delete my posts and comments",
            })
          }}</label
        >
        <var-button
          type="default"
          native-type="submit"
          :disabled="busy || !deletePassword"
          >{{
            t("delete_account", { defaultValue: "Delete account" })
          }}</var-button
        >
      </form>
    </SpacedVarCard>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { MyUserInfo, UserSettingsBackup } from "lemmy-js-client";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { apiSend, lemmyApi, requestError } from "../services/api";
import { reloadCurrentRoute } from "../router";
import {
  clearSession,
  refreshCurrentUser,
  updateCurrentUserSettings,
} from "../services/session";

const props = defineProps<{ user: MyUserInfo }>();
const { t } = useLocalization();
const router = useRouter();
const totpEnabled = ref(props.user.local_user_view.local_user.totp_2fa_enabled);
const totpUrl = ref("");
const totpCode = ref("");
const deletePassword = ref("");
const deleteContent = ref(false);
const busy = ref(false);
const error = ref("");
const notice = ref("");

async function generateTotp() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.generateTotpSecret();
    if (result.state !== "success") throw requestError(result);
    totpUrl.value = result.data.totp_secret_url;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to create a two-factor secret.",
          });
  } finally {
    busy.value = false;
  }
}
async function saveTotp() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.editTotp({
      totp_token: totpCode.value.trim(),
      enabled: !totpEnabled.value,
    });
    if (result.state !== "success") throw requestError(result);
    totpEnabled.value = result.data.enabled;
    updateCurrentUserSettings({ totp_2fa_enabled: result.data.enabled });
    totpUrl.value = "";
    totpCode.value = "";
    notice.value = t("saved", { defaultValue: "Security settings updated." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update two-factor authentication.",
          });
  } finally {
    busy.value = false;
  }
}
async function exportBackup() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.exportUserSettings();
    if (result.state !== "success") throw requestError(result);
    const blob = new Blob([result.data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "lemmy-account-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
    notice.value = t("exported", { defaultValue: "Backup downloaded." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to export backup." });
  } finally {
    busy.value = false;
  }
}
async function importBackup(files: Array<{ file?: File }>) {
  const file = files[0]?.file;
  if (!file) return;
  busy.value = true;
  error.value = "";
  try {
    const backup = JSON.parse(await file.text()) as UserSettingsBackup;
    const result = await lemmyApi.importUserSettings(backup);
    if (result.state !== "success") throw requestError(result);
    await refreshCurrentUser().catch(() => undefined);
    await reloadCurrentRoute(router);
    notice.value = t("imported", { defaultValue: "Backup imported." });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to import backup." });
  } finally {
    busy.value = false;
  }
}
async function deleteAccount() {
  busy.value = true;
  error.value = "";
  try {
    await apiSend("/api/v4/account", {
      method: "DELETE",
      body: JSON.stringify({
        password: deletePassword.value,
        delete_content: deleteContent.value,
      }),
    });
    clearSession();
    await router.replace("/");
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to delete account." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.security-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 1rem;
}
.form {
  display: grid;
  gap: 0.75rem;
}
.hint,
.security-grid > p {
  color: var(--color-on-surface-variant);
}
.secret {
  display: block;
  overflow-wrap: anywhere;
  padding: 0.75rem;
  background: var(--color-surface-container-low);
}
.toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.5rem;
}
.file-picker {
  display: inline-flex;
  width: fit-content;
  min-height: var(--button-normal-height, 36px);
  align-items: center;
  padding: var(--button-normal-padding, 0 16px);
  border: 0;
  border-radius: var(--button-border-radius, 4px);
  background: var(--button-default-color, #f5f5f5);
  color: var(--button-default-text-color, #555);
  cursor: pointer;
  font-size: var(--button-normal-font-size, 0.875rem);
}
.file-picker input {
  width: 1px;
  height: 1px;
  position: absolute;
  clip: rect(0, 0, 0, 0);
}
.danger-copy,
.error {
  color: var(--color-danger);
}
.success {
  color: var(--color-success);
}
.error,
.success {
  grid-column: 1 / -1;
}
</style>
