<template>
  <section class="auth-page" aria-labelledby="page-title">
    <SpacedVarCard>
      <template #title
        ><h1 id="page-title" tabindex="-1">
          {{ t("password_change", { defaultValue: "Change password" }) }}
        </h1></template
      >
      <form class="form-stack" @submit.prevent="submit">
        <LocalizedTextField
          v-model="password"
          type="password"
          label-key="new_password"
          autocomplete="new-password"
        />
        <LocalizedTextField
          v-model="verify"
          type="password"
          label-key="verify_password"
          autocomplete="new-password"
        />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-if="changed" role="status">
          {{ t("password_changed", { defaultValue: "Password changed." }) }}
        </p>
        <var-button
          native-type="submit"
          type="primary"
          :disabled="busy || password.length < 8 || password !== verify"
          >{{ busy ? t("loading") : t("save") }}</var-button
        >
      </form>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const route = useRoute();
const router = useRouter();
const { t } = useLocalization();
const password = ref("");
const verify = ref("");
const busy = ref(false);
const changed = ref(false);
const error = ref("");
async function submit() {
  if (
    busy.value ||
    password.value.length < 8 ||
    password.value !== verify.value
  )
    return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.changePasswordAfterReset({
      token: String(route.params.token),
      password: password.value,
      password_verify: verify.value,
    });
    if (result.state !== "success") throw requestError(result);
    changed.value = true;
    await router.replace("/login");
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("password_change_failed", {
            defaultValue: "Unable to change password.",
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
