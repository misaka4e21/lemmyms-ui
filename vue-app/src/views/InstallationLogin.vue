<template>
  <section
    class="installation-login-page page-shell page-shell--auth"
    aria-labelledby="page-title"
  >
    <SpacedVarCard>
      <template #title>
        <h1 id="page-title" tabindex="-1" class="type-headline">
          {{
            t("installation_administration", {
              defaultValue: "Deployment administration",
            })
          }}
        </h1>
      </template>
      <p class="type-body-2">
        {{
          t("installation_login_intro", {
            defaultValue:
              "Sign in with a deployment administrator account.",
          })
        }}
      </p>
      <form class="form-stack" @submit.prevent="submit">
        <p v-if="notice" class="installation-success" role="status">
          {{ notice }}
        </p>
        <LocalizedTextField
          v-model="username"
          label-key="username"
          autocomplete="username"
        />
        <LocalizedTextField
          v-model="password"
          type="password"
          label-key="password"
          autocomplete="current-password"
        />
        <p v-if="error" class="installation-error" role="alert">
          {{ error }}
        </p>
        <var-button
          type="primary"
          native-type="submit"
          :disabled="busy || !username.trim() || !password"
        >
          {{ busy ? t("loading") : t("login") }}
        </var-button>
      </form>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import LocalizedTextField from "../components/LocalizedTextField.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { installationReturnPath } from "../router";
import { loginInstallationAdminSession } from "../services/installationAdminSession";
import "../components/installation/installation-admin.css";

const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const username = ref("");
const password = ref("");
const busy = ref(false);
const error = ref("");

const notice = computed(() => {
  if (route.query.notice === "logout") {
    return t("installation_signed_out", {
      defaultValue: "You have signed out of deployment administration.",
    });
  }
  if (route.query.notice === "password") {
    return t("installation_password_changed", {
      defaultValue:
        "Password changed. Sign in again with your new password.",
    });
  }
  return "";
});

async function submit() {
  if (busy.value || !username.value.trim() || !password.value) return;
  busy.value = true;
  error.value = "";
  try {
    await loginInstallationAdminSession({
      username: username.value.trim(),
      password: password.value,
    });
    await router.replace(installationReturnPath(route.query.prev));
  } catch {
    error.value = t("installation_login_failed", {
      defaultValue:
        "Unable to sign in with those deployment administrator credentials.",
    });
  } finally {
    busy.value = false;
  }
}
</script>
