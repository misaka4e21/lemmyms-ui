<template>
  <section
    class="auth-page page-shell page-shell--form"
    aria-labelledby="page-title"
  >
    <SpacedVarCard v-if="!registrationOpen">
      <template #title
        ><h1 id="page-title" tabindex="-1" class="type-headline">
          {{
            t("registration_closed", { defaultValue: "Registration is closed" })
          }}
        </h1></template
      >
      <RouterLink to="/login">{{ t("login") }}</RouterLink>
    </SpacedVarCard>
    <SpacedVarCard v-else>
      <template #title
        ><h1 id="page-title" tabindex="-1" class="type-headline">
          {{ signupHeading }}
        </h1></template
      >
      <p v-if="localSite?.registration_mode === 'require_application'">
        {{
          t("registration_application_required", {
            defaultValue: "This instance requires a registration application.",
          })
        }}
      </p>
      <form class="form-stack" @submit.prevent="submit">
        <LocalizedTextField
          v-model="username"
          label-key="username"
          autocomplete="username"
          required
          :maxlength="20"
        />
        <LocalizedTextField
          v-model="email"
          type="email"
          label-key="email"
          autocomplete="email"
          :required="Boolean(localSite?.email_verification_required)"
        />
        <p v-if="email && !localSite?.email_verification_required" class="hint">
          {{
            t("no_password_reset", {
              defaultValue:
                "Without a verified email, password recovery may not be available.",
            })
          }}
        </p>
        <LocalizedTextField
          v-model="password"
          type="password"
          label-key="password"
          autocomplete="new-password"
        />
        <LocalizedTextField
          v-model="passwordVerify"
          type="password"
          label-key="verify_password"
          autocomplete="new-password"
        />
        <div
          v-if="localSite?.registration_mode === 'require_application'"
          class="field"
        >
          <MarkdownContent
            v-if="localSite.application_question"
            class="markdown"
            :source="localSite.application_question"
          />
          <MarkdownEditor
            v-model="answer"
            :label="
              t('application_question', {
                defaultValue: 'Registration question',
              })
            "
            context-key="registration:application"
            emoji-enabled
          />
        </div>
        <LocalizedTextField
          v-if="
            localSite?.registration_mode === 'require_invitation' || inviteToken
          "
          v-model="inviteToken"
          label-key="invite_token"
          autocomplete="off"
        />
        <div v-if="captcha?.ok" class="captcha-field">
          <VarletImage
            class="captcha-image"
            :src="`data:image/png;base64,${captcha.ok.png}`"
            :alt="t('captcha', { defaultValue: 'Captcha' })"
            :lazy="false"
          />
          <var-button
            v-if="captcha.ok.wav"
            native-type="button"
            :disabled="captchaPlaying"
            :title="t('play_captcha_audio')"
            :aria-label="t('play_captcha_audio')"
            @click="playCaptcha"
            ><var-icon name="play-circle-outline" aria-hidden="true"
          /></var-button>
          <LocalizedTextField
            v-model="captchaAnswer"
            label-key="enter_code"
            autocomplete="off"
          />
          <var-button type="default" :disabled="busy" @click="refreshCaptcha">{{
            t("refresh", { defaultValue: "Refresh" })
          }}</var-button>
        </div>
        <var-collapse
          v-if="contentWarning || localSite?.legal_information"
          v-model="legalExpanded"
        >
          <var-collapse-item
            name="legal"
            :title="
              t('legal_information', { defaultValue: 'Legal information' })
            "
          >
            <p v-if="contentWarning">{{ contentWarning }}</p>
            <MarkdownContent
              v-if="localSite?.legal_information"
              class="markdown"
              :source="localSite.legal_information"
            />
          </var-collapse-item>
        </var-collapse>
        <label v-if="localSite?.legal_information" class="check">
          <var-checkbox
            v-model="acceptedTerms"
            :aria-label="t('read_terms_and_conditions')"
            aria-required="true"
          />
          {{
            t("read_terms_and_conditions", {
              defaultValue: "I have read and agree to the terms and conditions",
            })
          }}
        </label>
        <label class="check"
          ><var-checkbox v-model="showNsfw" />{{
            t("show_nsfw", {
              defaultValue:
                "I understand and want to show content with warnings",
            })
          }}</label
        >
        <label class="check"
          ><var-checkbox v-model="stayLoggedIn" />{{
            t("stay_logged_in", { defaultValue: "Stay logged in" })
          }}</label
        >
        <var-input
          v-model="honeypot"
          class="honeypot"
          tabindex="-1"
          autocomplete="off"
          aria-hidden="true"
        />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-if="message" class="success" role="status">{{ message }}</p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="
            busy ||
            Boolean(localSite?.legal_information && !acceptedTerms) ||
            !username.trim() ||
            Boolean(localSite?.email_verification_required && !email.trim()) ||
            Boolean(
              localSite?.registration_mode === 'require_invitation' &&
              !inviteToken.trim(),
            ) ||
            Boolean(captcha?.ok && !captchaAnswer.trim()) ||
            password.length < 8 ||
            password !== passwordVerify
          "
          >{{ busy ? t("loading") : signupHeading }}</var-button
        >
        <RouterLink to="/login">{{ t("login") }}</RouterLink>
      </form>
    </SpacedVarCard>
    <SpacedVarCard v-if="providers.length">
      <template #title>{{
        t("oauth_use_external_provider", {
          defaultValue: "Or sign up with an external provider",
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
import { computed, onBeforeUnmount, ref } from "vue";
import type {
  GetCaptchaResponse,
  GetSiteResponse,
  PublicOAuthProvider,
} from "lemmy-js-client";
import { RouterLink, useRoute, useRouter } from "vue-router";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import MarkdownEditor from "../components/MarkdownEditor.vue";
import VarletImage from "../components/VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { login } from "../services/session";
import { safeExternalUrl } from "../services/url";

const { data } = useRouteData<{
  site: GetSiteResponse;
  captcha?: GetCaptchaResponse;
}>();
const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const site = computed(() => data.value?.site);
const localSite = computed(() => site.value?.site_view.local_site);
const contentWarning = computed(
  () => site.value?.site_view.site.content_warning,
);
const captcha = ref(data.value?.captcha);
const captchaPlaying = ref(false);
let captchaAudio: HTMLAudioElement | undefined;
const providers = computed(() => site.value?.oauth_providers ?? []);
const registrationOpen = computed(
  () => localSite.value?.registration_mode !== "closed",
);
const signupHeading = computed(() =>
  localSite.value?.registration_mode === "require_application"
    ? t("apply_to_join", { defaultValue: "Apply to join" })
    : t("sign_up", { defaultValue: "Sign up" }),
);
const username = ref("");
const email = ref("");
const password = ref("");
const passwordVerify = ref("");
const answer = ref("");
const inviteToken = ref(
  typeof route.query.token === "string" ? route.query.token : "",
);
const captchaAnswer = ref("");
const honeypot = ref("");
const showNsfw = ref(Boolean(site.value?.site_view.site.content_warning));
const stayLoggedIn = ref(false);
const acceptedTerms = ref(false);
const legalExpanded = ref<Array<string | number>>([]);
const busy = ref(false);
const error = ref("");
const message = ref("");

async function refreshCaptcha() {
  try {
    const result = await lemmyApi.getCaptcha();
    if (result.state !== "success") throw requestError(result);
    stopCaptchaAudio();
    captcha.value = result.data;
    captchaAnswer.value = "";
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("captcha_failed", { defaultValue: "Unable to refresh captcha." });
  }
}

function stopCaptchaAudio() {
  if (captchaAudio) {
    captchaAudio.pause();
    captchaAudio.onended = null;
    captchaAudio = undefined;
  }
  captchaPlaying.value = false;
}
async function playCaptcha() {
  const wav = captcha.value?.ok?.wav;
  if (!wav || captchaPlaying.value) return;
  captchaAudio ??= new Audio(`data:audio/wav;base64,${wav}`);
  const audio = captchaAudio;
  audio.onended = () => {
    if (captchaAudio === audio) {
      audio.currentTime = 0;
      captchaPlaying.value = false;
    }
  };
  captchaPlaying.value = true;
  try {
    await audio.play();
  } catch {
    if (captchaAudio === audio) {
      captchaPlaying.value = false;
      error.value = t("action_failed", {
        defaultValue: "Unable to play captcha audio.",
      });
    }
  }
}
onBeforeUnmount(stopCaptchaAudio);

async function submit() {
  if (
    !username.value.trim() ||
    password.value.length < 8 ||
    (localSite.value?.email_verification_required && !email.value.trim()) ||
    (localSite.value?.registration_mode === "require_invitation" &&
      !inviteToken.value.trim()) ||
    (captcha.value?.ok && !captchaAnswer.value.trim())
  )
    return;
  if (localSite.value?.legal_information && !acceptedTerms.value) {
    error.value = t("read_terms_and_conditions");
    return;
  }
  if (password.value !== passwordVerify.value) {
    error.value = t("passwords_dont_match", {
      defaultValue: "Passwords do not match.",
    });
    return;
  }
  busy.value = true;
  error.value = "";
  message.value = "";
  try {
    const result = await lemmyApi.register({
      username: username.value.trim(),
      email: email.value.trim() || undefined,
      password: password.value,
      password_verify: passwordVerify.value,
      show_nsfw: showNsfw.value,
      stay_logged_in: stayLoggedIn.value,
      answer: answer.value.trim() || undefined,
      token: inviteToken.value.trim() || undefined,
      honeypot: honeypot.value || undefined,
      captcha_uuid: captcha.value?.ok?.uuid,
      captcha_answer: captchaAnswer.value.trim() || undefined,
    });
    if (result.state !== "success") throw requestError(result);
    if (result.data.verify_email_sent || result.data.registration_created) {
      message.value = result.data.verify_email_sent
        ? t("verify_email_sent", {
            defaultValue: "Check your email to verify your account.",
          })
        : t("registration_application_sent", {
            defaultValue: "Your registration application was submitted.",
          });
      return;
    }
    await login({
      username_or_email: username.value.trim(),
      password: password.value,
      stay_logged_in: stayLoggedIn.value,
    });
    await router.replace("/");
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("registration_failed", {
            defaultValue: "Unable to complete registration.",
          });
    if (captcha.value?.ok) await refreshCaptcha();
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
    ? await crypto.subtle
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
  window.localStorage.setItem(
    "oauth_state",
    JSON.stringify({
      state,
      oauth_provider_id: provider.id,
      redirect_uri: redirectUri,
      prev: "/",
      code_verifier: verifier,
      expires_at: Date.now() + 300_000,
      show_nsfw: showNsfw.value,
      stay_logged_in: stayLoggedIn.value,
    }),
  );
  const params = new URLSearchParams({
    client_id: provider.client_id,
    response_type: "code",
    scope: provider.scopes,
    redirect_uri: redirectUri,
    state,
  });
  if (challenge) {
    params.set("code_challenge", challenge);
    params.set("code_challenge_method", "S256");
  }
  window.location.assign(`${authorizationEndpoint}?${params}`);
}
</script>

<style scoped>
.field {
  display: grid;
  gap: var(--space-2);
}
.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.captcha-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-3);
  align-items: center;
}
.captcha-field .captcha-image {
  width: min(100%, 18rem);
  grid-column: 1 / -1;
}
.error {
  color: var(--color-danger);
}
.success {
  color: var(--color-success);
}
.hint {
  color: var(--text-secondary);
}
.honeypot {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
}
.markdown :deep(img) {
  max-width: 100%;
}
</style>
