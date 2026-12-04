<template>
  <section class="form-page" aria-labelledby="page-title">
    <h1 id="page-title" tabindex="-1">
      {{
        t("create_multi_community", { defaultValue: "Create multi-community" })
      }}
    </h1>
    <SpacedVarCard class="form-card"
      ><form class="form-content" @submit.prevent="submit">
        <LocalizedTextField v-model="name" label-key="name" />
        <LocalizedTextField v-model="title" label-key="title" />
        <LocalizedTextField v-model="summary" label-key="summary" />
        <label class="field"
          ><span>{{ t("sidebar") }}</span
          ><var-input textarea v-model="sidebar" rows="8" />
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <LocalizedButton
          native-type="submit"
          :disabled="busy"
          label-key="create"
        /></form
    ></SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { ref } from "vue";
import { useRouter } from "vue-router";
import LocalizedButton from "../components/LocalizedButton.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const router = useRouter();
const { t } = useLocalization();
const name = ref("");
const title = ref("");
const summary = ref("");
const sidebar = ref("");
const busy = ref(false);
const error = ref("");

async function submit() {
  busy.value = true;
  error.value = "";
  try {
    const response = await lemmyApi.createMultiCommunity({
      name: name.value.trim(),
      title: title.value.trim() || undefined,
      summary: summary.value || undefined,
      sidebar: sidebar.value || undefined,
    });
    if (response.state !== "success") throw requestError(response);
    await router.push(objectPath('multi', response.data.multi_community_view.multi));
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("create_failed", {
            defaultValue: "Unable to create this multi-community.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.form-page {
  max-width: 52rem;
  margin: 0 auto;
}
.form-card {
  --card-padding: clamp(1rem, 3vw, 2rem);
  --card-border-radius: 0.75rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.form-content {
  display: grid;
  gap: 1.25rem;
}
.field {
  display: grid;
  gap: 0.5rem;
  font-weight: 600;
}
.error {
  color: var(--color-danger, #b00020);
}
</style>
