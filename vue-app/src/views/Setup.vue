<template>
  <section class="setup-page" aria-labelledby="page-title">
    <header>
      <p class="eyebrow">Lemmy</p>
      <h1 id="page-title" tabindex="-1">
        {{ t("lemmy_instance_setup", { defaultValue: "Instance setup" }) }}
      </h1>
      <p class="intro">
        {{
          t("setup_description", {
            defaultValue:
              "Create the first administrator account and configure this Lemmy site.",
          })
        }}
      </p>
    </header>
    <SpacedVarCard v-if="site?.site_view.local_site.site_setup">
      <template #title>{{
        t("setup_complete", { defaultValue: "Setup is complete" })
      }}</template>
      <RouterLink to="/">{{
        t("home", { defaultValue: "Go to home" })
      }}</RouterLink>
    </SpacedVarCard>
    <SpacedVarCard v-else-if="!myUser">
      <template #title>{{
        t("setup_admin", { defaultValue: "Create administrator account" })
      }}</template>
      <form class="form" @submit.prevent="register">
        <LocalizedTextField
          v-model="username"
          label-key="username"
          autocomplete="username"
        />
        <LocalizedTextField
          v-model="email"
          label-key="email"
          type="email"
          autocomplete="email"
        />
        <LocalizedTextField
          v-model="password"
          label-key="password"
          type="password"
          autocomplete="new-password"
        />
        <LocalizedTextField
          v-model="passwordVerify"
          label-key="verify_password"
          type="password"
          autocomplete="new-password"
        />
        <label class="toggle"
          ><var-checkbox v-model="showNsfw" />{{
            t("show_nsfw", { defaultValue: "Show content with warnings" })
          }}</label
        >
        <div v-if="captcha?.ok" class="captcha">
          <VarletImage
            class="captcha-image"
            :src="'data:image/png;base64,' + captcha.ok.png"
            alt="CAPTCHA"
            :lazy="false"
          />
          <LocalizedTextField
            v-model="captchaAnswer"
            label-key="captcha_answer"
            autocomplete="off"
          />
          <var-button
            type="default"
            :disabled="busy"
            @click.prevent="refreshCaptcha"
            >{{ t("refresh", { defaultValue: "Refresh" }) }}</var-button
          >
        </div>
        <LocalizedTextField
          v-if="site?.site_view.local_site.application_question"
          v-model="answer"
          label-key="application_question"
        />
        <label class="honeypot" aria-hidden="true"
          >Website<var-input
            v-model="honeypot"
            tabindex="-1"
            autocomplete="off"
        /></label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-if="notice" class="success" role="status">{{ notice }}</p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="
            busy ||
            !username.trim() ||
            password.length < 8 ||
            password !== passwordVerify
          "
        >
          {{
            busy
              ? t("loading")
              : t("sign_up", { defaultValue: "Create account" })
          }}
        </var-button>
      </form>
    </SpacedVarCard>
    <SpacedVarCard v-else>
      <template #title>{{
        t("site", { defaultValue: "Site details" })
      }}</template>
      <form class="form" @submit.prevent="createSite">
        <LocalizedTextField v-model="siteForm.name" label-key="name" />
        <LocalizedTextField v-model="siteForm.summary" label-key="summary" />
        <label
          >{{ t("sidebar", { defaultValue: "Sidebar" })
          }}<var-input
            v-model="siteForm.sidebar"
            textarea
            :autosize="{ minRows: 3, maxRows: 10 }"
        /></label>
        <label
          >{{ t("content_warning", { defaultValue: "Content warning" })
          }}<var-input v-model="siteForm.content_warning"
        /></label>
        <label
          >{{
            t("application_question", {
              defaultValue: "Registration application question",
            })
          }}<var-input
            v-model="siteForm.application_question"
            textarea
            :autosize="{ minRows: 2, maxRows: 6 }"
        /></label>
        <label
          >{{ t("legal_information", { defaultValue: "Legal information" })
          }}<var-input
            v-model="siteForm.legal_information"
            textarea
            :autosize="{ minRows: 2, maxRows: 8 }"
        /></label>
        <LocalizedSelect
          :label="t('registration_mode', { defaultValue: 'Registration mode' })"
          :model-value="siteForm.registration_mode ?? 'open'"
          :options="registrationOptions"
          @update:model-value="setSite('registration_mode', $event)"
        />
        <LocalizedSelect
          :label="t('default_listing_type', { defaultValue: 'Default feed' })"
          :model-value="siteForm.default_post_listing_type ?? 'local'"
          :options="listingOptions"
          @update:model-value="setSite('default_post_listing_type', $event)"
        />
        <LocalizedSelect
          :label="t('post_listing_mode', { defaultValue: 'Post display mode' })"
          :model-value="siteForm.default_post_listing_mode ?? 'list'"
          :options="modeOptions"
          @update:model-value="setSite('default_post_listing_mode', $event)"
        />
        <label class="toggle"
          ><var-checkbox v-model="siteForm.email_verification_required" />{{
            t("email_verification_required", {
              defaultValue: "Require email verification",
            })
          }}</label
        >
        <label class="toggle"
          ><var-checkbox v-model="siteForm.private_instance" />{{
            t("private_instance", { defaultValue: "Private instance" })
          }}</label
        >
        <label class="toggle"
          ><var-checkbox v-model="siteForm.federation_enabled" />{{
            t("federation_enabled", { defaultValue: "Enable federation" })
          }}</label
        >
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="busy || !siteForm.name.trim()"
          >{{ busy ? t("loading") : t("save") }}</var-button
        >
      </form>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import type {
  CreateSite,
  GetCaptchaResponse,
  GetSiteResponse,
  MyUserInfo,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import VarletImage from "../components/VarletImage.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { apiSend, lemmyApi, requestError } from "../services/api";
import { login } from "../services/session";

type SetupData = {
  site: GetSiteResponse;
  myUser?: MyUserInfo;
  captcha?: GetCaptchaResponse;
};
const { data } = useRouteData<SetupData>();
const { t } = useLocalization();
const router = useRouter();
const site = computed(() => data.value?.site);
const myUser = computed(() => data.value?.myUser);
const captcha = ref(data.value?.captcha);
const username = ref("");
const email = ref("");
const password = ref("");
const passwordVerify = ref("");
const showNsfw = ref(true);
const captchaAnswer = ref("");
const answer = ref("");
const honeypot = ref("");
const busy = ref(false);
const error = ref("");
const notice = ref("");
const siteForm = reactive<CreateSite>({
  name: site.value?.site_view.site.name ?? "",
  summary: site.value?.site_view.site.summary,
  sidebar: site.value?.site_view.site.sidebar,
  content_warning: site.value?.site_view.site.content_warning,
  registration_mode:
    site.value?.site_view.local_site.registration_mode ?? "open",
  default_post_listing_type:
    site.value?.site_view.local_site.default_post_listing_type ?? "local",
  default_post_listing_mode:
    site.value?.site_view.local_site.default_post_listing_mode ?? "list",
  email_verification_required:
    site.value?.site_view.local_site.email_verification_required ?? false,
  private_instance:
    site.value?.site_view.local_site.private_instance ?? false,
  federation_enabled:
    site.value?.site_view.local_site.federation_enabled ?? true,
});
const registrationOptions = [
  "open",
  "require_application",
  "require_invitation",
  "closed",
].map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
const listingOptions = ["all", "local", "subscribed"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
const modeOptions = ["list", "card", "small_card"].map(value => ({
  label: t(value.replaceAll("_", " "), {
    defaultValue: value.replaceAll("_", " "),
  }),
  value,
}));
function setSite(
  key: keyof CreateSite,
  value: string | number | Array<string | number>,
) {
  (siteForm as Record<string, unknown>)[key] = value;
}
async function refreshCaptcha() {
  try {
    const result = await lemmyApi.getCaptcha();
    if (result.state !== "success") throw requestError(result);
    captcha.value = result.data;
    captchaAnswer.value = "";
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("captcha_failed", { defaultValue: "Unable to refresh CAPTCHA." });
  }
}
async function register() {
  if (password.value !== passwordVerify.value) {
    error.value = t("passwords_dont_match", {
      defaultValue: "Passwords do not match.",
    });
    return;
  }
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await apiSend("/api/v4/account/auth/register", {
      method: "POST",
      body: JSON.stringify({
        username: username.value.trim(),
        email: email.value.trim() || undefined,
        password: password.value,
        password_verify: passwordVerify.value,
        show_nsfw: showNsfw.value,
        answer: answer.value.trim() || undefined,
        captcha_uuid: captcha.value?.ok?.uuid,
        captcha_answer: captchaAnswer.value.trim() || undefined,
        honeypot: honeypot.value || undefined,
      }),
    });
    await login({
      username_or_email: username.value.trim(),
      password: password.value,
    });
    await router.replace({ path: "/setup", query: { step: "site" } });
    window.location.reload();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("registration_failed", {
            defaultValue: "Unable to create the administrator account.",
          });
    if (captcha.value?.ok) await refreshCaptcha();
  } finally {
    busy.value = false;
  }
}
async function createSite() {
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.createSite(siteForm);
    if (result.state !== "success") throw requestError(result);
    await router.replace("/");
    window.location.reload();
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to create site configuration.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.setup-page {
  display: grid;
  gap: 1rem;
  max-width: 54rem;
  margin: 0 auto;
}
.setup-page h1 {
  margin: 0.25rem 0;
}
.eyebrow,
.intro {
  color: var(--color-on-surface-variant);
}
.form {
  display: grid;
  gap: 1rem;
}
.form label:not(.toggle):not(.honeypot) {
  display: grid;
  gap: 0.4rem;
}
.toggle {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 2.75rem;
}
.captcha {
  display: flex;
  align-items: end;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.captcha .captcha-image {
  max-height: 5rem;
  object-fit: contain;
}
.honeypot {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}
.error {
  color: var(--color-danger);
}
.success {
  color: var(--color-success);
}
</style>
