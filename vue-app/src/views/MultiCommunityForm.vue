<template>
  <section
    class="form-page page-stack page-shell page-shell--form"
    aria-labelledby="page-title"
  >
    <PageHeader
      :title="
        t('create_multi_community', { defaultValue: 'Create multi-community' })
      "
    />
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
import PageHeader from "../components/layout/PageHeader.vue";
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
    await router.push(
      objectPath("multi", response.data.multi_community_view.multi),
    );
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
.form-card {
  --card-padding: var(--space-5);
  --card-border-radius: var(--radius-sm);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.form-content {
  display: grid;
  gap: var(--space-5);
}
.field {
  display: grid;
  gap: var(--space-2);
  font-weight: var(--weight-medium);
}
.error {
  color: var(--color-danger, #b00020);
}
</style>
