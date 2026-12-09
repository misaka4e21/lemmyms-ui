<template>
  <section
    class="auth-page page-shell page-shell--auth"
    aria-labelledby="page-title"
  >
    <SpacedVarCard>
      <template #title
        ><h1 id="page-title" tabindex="-1" class="type-headline">
          {{ t("verify_email", { defaultValue: "Verify email" }) }}
        </h1></template
      >
      <p v-if="busy" role="status">
        {{ t("loading", { defaultValue: "Verifying email…" }) }}
      </p>
      <p v-if="message" role="status">{{ message }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="actions">
        <var-button
          v-if="error"
          type="default"
          :disabled="busy || unavailable"
          @click="verify"
          >{{ t("retry", { defaultValue: "Retry" }) }}</var-button
        >
        <RouterLink to="/login">{{ t("login") }}</RouterLink>
      </div>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const route = useRoute();
const router = useRouter();
const { t } = useLocalization();
const busy = ref(false);
const unavailable = ref(false);
const error = ref("");
const message = ref("");
async function verify() {
  busy.value = true;
  error.value = "";
  message.value = "";
  unavailable.value = false;
  try {
    const result = await lemmyApi.verifyEmail({
      token: String(route.params.token),
    });
    if (result.state !== "success") throw requestError(result);
    message.value = t("email_verified", {
      defaultValue: "Email verified. You can now sign in.",
    });
    await router.replace("/login");
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("email_verification_failed", {
            defaultValue: "Email verification failed.",
          });
    unavailable.value = error.value.includes("not_found");
    if (unavailable.value)
      error.value = t("email_verification_link_unavailable", {
        defaultValue:
          "This verification link is unavailable or may already have been used.",
      });
  } finally {
    busy.value = false;
  }
}
onMounted(() => void verify());
</script>

<style scoped>
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: center;
}
.error {
  color: var(--color-danger);
}
</style>
