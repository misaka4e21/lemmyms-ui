<template>
  <SpacedVarCard id="oauth-providers" class="settings-card">
    <template #title>{{
      t("oauth_config", { defaultValue: "OAuth providers" })
    }}</template>
    <div class="provider-list">
      <article
        v-for="provider in providers"
        :key="provider.id"
        class="provider-item"
      >
        <div>
          <strong>{{ provider.display_name }}</strong
          ><span>{{ provider.issuer }}</span>
        </div>
        <span>{{
          provider.enabled
            ? t("enabled", { defaultValue: "Enabled" })
            : t("disabled", { defaultValue: "Disabled" })
        }}</span>
        <var-button
          type="default"
          size="small"
          :disabled="busy"
          @click="editProvider(provider)"
          >{{ t("edit") }}</var-button
        >
        <var-button
          type="danger"
          size="small"
          :disabled="busy"
          @click="deleteProvider(provider.id)"
          >{{ t("delete") }}</var-button
        >
      </article>
      <p v-if="!providers.length">
        {{
          t("no_oauth_providers_blurb", {
            defaultValue: "No external identity providers are configured.",
          })
        }}
      </p>
    </div>
    <section v-if="presets.length" class="provider-presets">
      <h3>{{ t("oauth_provider_presets", { defaultValue: "Presets" }) }}</h3>
      <div class="preset-actions">
        <var-button
          v-for="preset in presets"
          :key="preset.issuer"
          type="default"
          size="small"
          :disabled="
            busy || providers.some(provider => provider.issuer === preset.issuer)
          "
          @click="applyPreset(preset)"
        >
          {{ preset.display_name }}
        </var-button>
      </div>
    </section>
    <form class="form-grid provider-form" @submit.prevent="saveProvider">
      <h3 class="wide">
        {{
          editingProvider
            ? t("edit_oauth_provider", { defaultValue: "Edit provider" })
            : t("add_oauth_provider", { defaultValue: "Add provider" })
        }}
      </h3>
      <label
        >{{ t("oauth_display_name", { defaultValue: "Display name" })
        }}<var-input v-model="oauthForm.display_name"
      /></label>
      <label
        >{{ t("oauth_issuer", { defaultValue: "Issuer" })
        }}<var-input
          v-model="oauthForm.issuer"
          :disabled="Boolean(editingProvider)"
      /></label>
      <label
        >{{
          t("oauth_authorization_endpoint", {
            defaultValue: "Authorization endpoint",
          })
        }}<var-input v-model="oauthForm.authorization_endpoint"
      /></label>
      <label
        >{{ t("oauth_token_endpoint", { defaultValue: "Token endpoint" })
        }}<var-input v-model="oauthForm.token_endpoint"
      /></label>
      <label
        >{{
          t("oauth_userinfo_endpoint", {
            defaultValue: "Userinfo endpoint",
          })
        }}<var-input v-model="oauthForm.userinfo_endpoint"
      /></label>
      <label
        >{{ t("oauth_id_claim", { defaultValue: "ID claim" })
        }}<var-input v-model="oauthForm.id_claim"
      /></label>
      <label
        >{{ t("oauth_client_id", { defaultValue: "Client ID" })
        }}<var-input
          v-model="oauthForm.client_id"
          :disabled="Boolean(editingProvider)"
      /></label>
      <label
        >{{
          t("oauth_client_secret", {
            defaultValue: "Client secret (leave blank to keep current)",
          })
        }}<var-input v-model="oauthForm.client_secret" type="password"
      /></label>
      <label
        >{{ t("oauth_scopes", { defaultValue: "Scopes" })
        }}<var-input v-model="oauthForm.scopes"
      /></label>
      <label
        >{{ t("oauth_username_claim", { defaultValue: "Username claim" })
        }}<var-input v-model="oauthForm.username_claim"
      /></label>
      <div class="wide toggles">
        <label
          ><var-checkbox v-model="oauthForm.enabled" />
          {{ t("enabled", { defaultValue: "Enabled" }) }}</label
        >
        <label
          ><var-checkbox v-model="oauthForm.auto_verify_email" />
          {{
            t("oauth_auto_verify_email", {
              defaultValue: "Automatically verify email",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="oauthForm.account_linking_enabled" />
          {{
            t("oauth_account_linking_enabled", {
              defaultValue: "Allow account linking",
            })
          }}</label
        >
        <label
          ><var-checkbox v-model="oauthForm.use_pkce" />
          {{ t("oauth_use_pkce", { defaultValue: "Use PKCE" }) }}</label
        >
      </div>
      <p v-if="oauthError" class="error wide" role="alert">
        {{ oauthError }}
      </p>
      <div class="wide actions">
        <var-button
          type="primary"
          native-type="submit"
          :disabled="
            busy ||
            !oauthForm.display_name.trim() ||
            !oauthForm.authorization_endpoint.trim() ||
            !oauthForm.token_endpoint.trim() ||
            !oauthForm.userinfo_endpoint.trim() ||
            !oauthForm.client_id.trim() ||
            (!editingProvider && !oauthForm.client_secret.trim())
          "
          >{{
            editingProvider
              ? t("save")
              : t("add_oauth_provider", { defaultValue: "Add provider" })
          }}</var-button
        ><var-button
          v-if="editingProvider"
          type="default"
          :disabled="busy"
          @click="clearProviderForm"
          >{{ t("cancel") }}</var-button
        >
      </div>
    </form>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { toRefs } from "vue";
import type { CreateOAuthProvider } from "lemmy-js-client";

import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import type { AdminSettingsApi, AdminSettingsState } from "./useAdminSettings";

const props = defineProps<{
  settings: AdminSettingsState;
  api: AdminSettingsApi;
}>();
const { busy, editingProvider, notice, oauthError, oauthForm, providers } =
  toRefs(props.settings);
const { clearProviderForm, deleteProvider, editProvider, saveProvider } =
  props.api;
const { t } = useLocalization();

type ProviderPreset = Partial<CreateOAuthProvider> &
  Pick<CreateOAuthProvider, "display_name" | "issuer">;

const presets: ProviderPreset[] = [
  {
    display_name: "Privacy Portal",
    issuer: "https://api.privacyportal.org/",
    authorization_endpoint: "https://app.privacyportal.org/oauth/authorize",
    token_endpoint: "https://api.privacyportal.org/oauth/token",
    userinfo_endpoint: "https://api.privacyportal.org/oauth/userinfo",
    id_claim: "sub",
    scopes: "openid email",
    auto_verify_email: true,
    account_linking_enabled: true,
    enabled: true,
  },
  {
    display_name: "GitHub",
    issuer: "https://github.com/",
    authorization_endpoint: "https://github.com/login/oauth/authorize",
    token_endpoint: "https://github.com/login/oauth/access_token",
    userinfo_endpoint: "https://api.github.com/user",
    id_claim: "id",
    scopes: "user:email",
    auto_verify_email: true,
    account_linking_enabled: true,
    enabled: true,
  },
  {
    display_name: "Reddit",
    issuer: "https://reddit.com/",
    authorization_endpoint: "https://www.reddit.com/api/v1/authorize",
    token_endpoint: "https://www.reddit.com/api/v1/access_token",
    userinfo_endpoint: "https://oauth.reddit.com/api/v1/me",
    id_claim: "id",
    scopes: "identity",
    auto_verify_email: true,
    account_linking_enabled: true,
    enabled: true,
  },
];

function applyPreset(preset: ProviderPreset) {
  editingProvider.value = undefined;
  Object.assign(oauthForm.value, preset, {
    client_id: "",
    client_secret: "",
    username_claim: "",
  });
  oauthError.value = "";
}
</script>

<style scoped>
.provider-presets {
  display: grid;
  gap: var(--space-2);
  margin-block: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--divider);
}
.provider-presets h3 {
  margin: 0;
  font-size: var(--font-size-subtitle);
  line-height: var(--line-height-subtitle);
}
.preset-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
