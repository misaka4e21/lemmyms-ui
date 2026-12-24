<template>
  <section
    class="auth-page page-shell page-shell--auth"
    aria-labelledby="page-title"
  >
    <SpacedVarCard>
      <template #title
        ><h1 id="page-title" tabindex="-1" class="type-headline">
          {{ t("login") }}
        </h1></template
      >
      <form class="form-stack" @submit.prevent="submit">
        <p v-if="passwordChanged" class="success" role="status">
          {{
            t("password_changed", {
              defaultValue: "Password changed. Sign in with your new password.",
            })
          }}
        </p>
        <LocalizedTextField
          v-model="username"
          label-key="email_or_username"
          autocomplete="username"
        />
        <LocalizedTextField
          v-model="password"
          type="password"
          label-key="password"
          autocomplete="current-password"
        />
        <LocalizedTextField
          v-if="needsTotp"
          v-model="totp"
          label-key="totp_2fa_token"
          autocomplete="one-time-code"
        />
        <label class="check"
          ><var-checkbox v-model="stayLoggedIn" />{{
            t("stay_logged_in", { defaultValue: "Stay logged in" })
          }}</label
        >
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="busy || !username.trim() || !password"
          >{{ busy ? t("loading") : t("login") }}</var-button
        >
        <div class="links">
          <RouterLink to="/login_reset">{{
            t("forgot_password", { defaultValue: "Forgot password?" })
          }}</RouterLink
          ><RouterLink v-if="registrationOpen" to="/signup">{{
            t("sign_up", { defaultValue: "Sign up" })
          }}</RouterLink>
        </div>
        <var-button
          v-if="resendEmail"
          type="default"
          :disabled="busy"
          @click="resendVerification"
          >{{
            t("resend_verification_email", {
              defaultValue: "Resend verification email",
            })
          }}</var-button
        >
      </form>
    </SpacedVarCard>
    <SpacedVarCard v-if="providers.length" class="oauth-card">
      <template #title>{{
        t("oauth_use_external_provider", {
          defaultValue: "Continue with an external provider",
        })
      }}</template>
      <div class="form-stack">
        <var-button
          v-for="provider in providers"
          :key="provider.id"
          type="default"
          @click="startOAuth(provider)"
          >{{ provider.display_name }}</var-button
        >
      </div>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { GetSiteResponse, PublicOAuthProvider } from "lemmy-js-client";
import { RouterLink, useRoute, useRouter } from "vue-router";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { login } from "../services/session";
import { safeExternalUrl, safeReturnPath } from "../services/url";

const { data } = useRouteData<GetSiteResponse>();
const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const username = ref("");
const password = ref("");
const totp = ref("");
const needsTotp = ref(false);
const stayLoggedIn = ref(false);
const passwordChanged = computed(() => route.query.passwordChanged === "true");
const busy = ref(false);
const error = ref("");
const resendEmail = ref("");
const providers = computed(() => data.value?.oauth_providers ?? []);
const registrationOpen = computed(
  () => data.value?.site_view.local_site.registration_mode !== "closed",
);

async function submit() {
  busy.value = true;
  error.value = "";
  resendEmail.value = "";
  try {
    await login({
      username_or_email: username.value.trim(),
      password: password.value,
      stay_logged_in: stayLoggedIn.value,
      ...(totp.value ? { totp_2fa_token: totp.value } : {}),
    });
    await router.replace(safeReturnPath(route.query.prev));
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    if (message.includes("missing_totp_token")) needsTotp.value = true;
    else if (message.includes("email_not_verified"))
      resendEmail.value = username.value.trim();
    error.value = t(message, { defaultValue: message });
  } finally {
    busy.value = false;
  }
}

async function resendVerification() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.resendVerificationEmail({
      email: resendEmail.value,
    });
    if (result.state !== "success") throw requestError(result);
    error.value = t("verify_email_sent", {
      defaultValue: "Verification email sent.",
    });
    resendEmail.value = "";
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to resend verification email.",
          });
  } finally {
    busy.value = false;
  }
}

function randomBase64Url(size: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  let binary = "";
  bytes.forEach(byte => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
async function startOAuth(provider: PublicOAuthProvider) {
  const authorizationEndpoint = safeExternalUrl(
    provider.authorization_endpoint,
  );
  if (!authorizationEndpoint) {
    error.value = t("oauth_provider_invalid", {
      defaultValue: "This OAuth provider has an invalid authorization URL.",
    });
    return;
  }
  const state = randomBase64Url(24);
  const redirectUri = `${window.location.origin}/oauth/callback`;
  const verifier = provider.use_pkce ? randomBase64Url(48) : undefined;
  const challenge = verifier
    ? crypto.subtle
        .digest("SHA-256", new TextEncoder().encode(verifier))
        .then(hash => {
          let binary = "";
          new Uint8Array(hash).forEach(byte => {
            binary += String.fromCharCode(byte);
          });
          return btoa(binary)
            .replaceAll("+", "-")
            .replaceAll("/", "_")
            .replaceAll("=", "");
        })
    : undefined;
  const oauthState = {
    state,
    oauth_provider_id: provider.id,
    redirect_uri: redirectUri,
    prev: typeof route.query.prev === "string" ? route.query.prev : "/",
    code_verifier: verifier,
    expires_at: Date.now() + 5 * 60_000,
    stay_logged_in: stayLoggedIn.value,
  };
  window.localStorage.setItem("oauth_state", JSON.stringify(oauthState));
  const params = new URLSearchParams({
    client_id: provider.client_id,
    response_type: "code",
    scope: provider.scopes,
    redirect_uri: redirectUri,
    state,
  });
  if (provider.use_pkce && challenge) {
    params.set("code_challenge", await challenge);
    params.set("code_challenge_method", "S256");
  }
  window.location.assign(`${authorizationEndpoint}?${params}`);
}
</script>

<style scoped>
.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.links {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
}
.error {
  color: var(--color-danger);
  overflow-wrap: anywhere;
}
.success {
  color: var(--color-success);
}
.oauth-card {
  --card-padding: var(--space-4);
  --card-border-radius: var(--radius-sm);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
</style>
