<template>
  <section class="auth-page" aria-labelledby="page-title">
    <SpacedVarCard>
      <template #title
        ><h1 id="page-title" tabindex="-1">
          {{ t("forgot_password", { defaultValue: "Forgot password" }) }}
        </h1></template
      >
      <p>
        {{
          t("password_reset_description", {
            defaultValue:
              "Enter the email address associated with your account. If it can be verified, the server will send a password reset link.",
          })
        }}
      </p>
      <form class="form-stack" @submit.prevent="submit">
        <LocalizedTextField
          v-model="email"
          type="email"
          label-key="email"
          autocomplete="email"
        />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-if="sent" role="status">
          {{
            t("reset_password_mail_sent", {
              defaultValue:
                "If the address is eligible, a reset email has been sent.",
            })
          }}
        </p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="busy || !validEmail(email.trim())"
          >{{
            busy
              ? t("loading")
              : t("reset_password", { defaultValue: "Send reset link" })
          }}</var-button
        >
        <RouterLink to="/login">{{ t("login") }}</RouterLink>
      </form>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";
import { validEmail } from "../services/validation";

const { t } = useLocalization();
const email = ref("");
const busy = ref(false);
const sent = ref(false);
const error = ref("");
async function submit() {
  if (busy.value || !validEmail(email.value.trim())) return;
  busy.value = true;
  sent.value = false;
  error.value = "";
  try {
    const result = await lemmyApi.resetPassword({ email: email.value.trim() });
    if (result.state !== "success") throw requestError(result);
    sent.value = true;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("reset_password_failed", {
            defaultValue: "Unable to request password reset.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.auth-page {
  max-width: 34rem;
  margin: 2rem auto;
}
.form-stack {
  display: grid;
  gap: 1rem;
}
.error {
  color: var(--color-danger);
}
</style>
