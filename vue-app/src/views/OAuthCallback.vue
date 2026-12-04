<template>
  <section class="auth-page" aria-labelledby="page-title">
    <SpacedVarCard>
      <template #title
        ><h1 id="page-title" tabindex="-1">
          {{ t("oauth_login", { defaultValue: "External sign in" }) }}
        </h1></template
      >
      <p v-if="busy" role="status">
        {{ t("loading", { defaultValue: "Completing sign in…" }) }}
      </p>
      <form
        v-if="needsTotp || needsRegistration"
        class="form-stack"
        @submit.prevent="completeOAuth"
      >
        <LocalizedTextField
          v-if="needsTotp"
          v-model="totp"
          label-key="totp_2fa_token"
          autocomplete="one-time-code"
        />
        <template v-if="needsRegistration">
          <LocalizedTextField
            v-model="username"
            label-key="username"
            autocomplete="username"
          />
          <label v-if="localSite?.application_question" class="field"
            >{{
              t("application_question", {
                defaultValue: "Registration question",
              })
            }}
            <MarkdownContent :source="localSite.application_question" />
            <var-input v-model="answer" textarea
          /></label>
          <label class="check"
            ><var-checkbox v-model="showNsfw" />{{
              t("show_nsfw", { defaultValue: "Show content with warnings" })
            }}</label
          >
        </template>
        <label class="check"
          ><var-checkbox v-model="stayLoggedIn" />{{
            t("stay_logged_in", { defaultValue: "Stay logged in" })
          }}</label
        >
        <var-button native-type="submit" type="primary" :disabled="busy">{{
          t("submit")
        }}</var-button>
      </form>
      <p v-if="message" role="status">{{ message }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <RouterLink v-if="message || error" to="/login">{{
        t("login")
      }}</RouterLink>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { GetSiteResponse } from "lemmy-js-client";
import { RouterLink, useRoute, useRouter } from "vue-router";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { validateSession } from "../services/session";

type OAuthState = {
  state: string;
  oauth_provider_id: number;
  redirect_uri: string;
  prev: string;
  code_verifier?: string;
  expires_at: number;
  show_nsfw?: boolean;
  stay_logged_in?: boolean;
};
const { data } = useRouteData<GetSiteResponse>();
const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const localSite = computed(() => data.value?.site_view.local_site);
const busy = ref(false);
const needsTotp = ref(false);
const needsRegistration = ref(false);
const error = ref("");
const message = ref("");
const totp = ref("");
const username = ref("");
const answer = ref("");
const showNsfw = ref(false);
const stayLoggedIn = ref(false);
const oauthState = ref<OAuthState>();
const code = computed(() =>
  typeof route.query.code === "string" ? route.query.code : "",
);
const callbackState = computed(() =>
  typeof route.query.state === "string" ? route.query.state : "",
);

async function completeOAuth() {
  const saved = oauthState.value;
  if (!saved || !code.value) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.authenticateWithOAuth({
      code: code.value,
      oauth_provider_id: saved.oauth_provider_id,
      redirect_uri: saved.redirect_uri,
      pkce_code_verifier: saved.code_verifier,
      totp_2fa_token: totp.value || undefined,
      username: username.value.trim() || undefined,
      answer: answer.value.trim() || undefined,
      show_nsfw: showNsfw.value,
      stay_logged_in: stayLoggedIn.value,
    });
    if (result.state !== "success") throw requestError(result);
    if (await validateSession()) {
      window.localStorage.removeItem("oauth_state");
      await router.replace(
        saved.prev.startsWith("/") && !saved.prev.startsWith("//")
          ? saved.prev
          : "/",
      );
      return;
    }
    window.localStorage.removeItem("oauth_state");
    message.value = result.data.verify_email_sent
      ? t("verify_email_sent", {
          defaultValue: "Check your email to verify the account.",
        })
      : t("registration_application_sent", {
          defaultValue: "Your registration application was submitted.",
        });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    if (reason.includes("missing_totp_token")) needsTotp.value = true;
    else if (
      reason.includes("registration_username_required") ||
      reason.includes("registration_application_answer_required")
    )
      needsRegistration.value = true;
    else {
      error.value = t(reason, { defaultValue: reason });
      window.localStorage.removeItem("oauth_state");
    }
  } finally {
    busy.value = false;
  }
}

onMounted(() => {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem("oauth_state") ?? "null",
    ) as OAuthState | null;
    if (
      !saved ||
      !saved.state ||
      saved.state !== callbackState.value ||
      !saved.oauth_provider_id ||
      saved.expires_at < Date.now() ||
      !code.value
    )
      throw new Error("oauth_authorization_invalid");
    oauthState.value = saved;
    stayLoggedIn.value = Boolean(saved.stay_logged_in);
    showNsfw.value = Boolean(saved.show_nsfw);
    void completeOAuth();
  } catch (cause) {
    error.value = t(
      cause instanceof Error ? cause.message : "oauth_authorization_invalid",
      { defaultValue: "OAuth authorization is invalid or expired." },
    );
    window.localStorage.removeItem("oauth_state");
  }
});
</script>

<style scoped>
.auth-page {
  max-width: 40rem;
  margin: 2rem auto;
}
.form-stack {
  display: grid;
  gap: 1rem;
}
.field {
  display: grid;
  gap: 0.5rem;
}
.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.error {
  color: var(--color-danger);
  overflow-wrap: anywhere;
}
</style>
