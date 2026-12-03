<template>
  <section class="message-page" aria-labelledby="page-title">
    <header class="page-header">
      <p class="eyebrow">{{ t("notifications") }}</p>
      <h1 id="page-title" tabindex="-1">
        {{ t("send_message", { defaultValue: "Send a private message" }) }}
      </h1>
    </header>
    <SpacedVarCard v-if="recipient">
      <template #title>
        {{
          recipient.person_view.person.display_name ||
          recipient.person_view.person.name
        }}
      </template>
      <template #subtitle>{{ recipient.person_view.person.name }}</template>
      <form class="message-form" @submit.prevent="send">
        <MarkdownEditor
          :key="`private-message:${recipient.person_view.person.id}`"
          v-model="content"
          :label="t('message', { defaultValue: 'Message' })"
          :context-key="`private-message:${recipient.person_view.person.id}`"
          emoji-enabled
          :disabled="busy"
          :max-length="10000"
          uploads-enabled
          :upload-disabled="
            data?.site?.site_view?.local_site?.image_upload_disabled ?? false
          "
        />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-if="sent" class="success" role="status">
          {{ t("message_sent", { defaultValue: "Your message was sent." }) }}
        </p>
        <div class="actions">
          <var-button
            native-type="submit"
            type="primary"
            :disabled="busy || !content.trim()"
          >
            {{ busy ? t("loading") : t("send", { defaultValue: "Send" }) }}
          </var-button>
          <RouterLink to="/notifications?type=private_message">
            {{ t("back_to_inbox", { defaultValue: "Back to inbox" }) }}
          </RouterLink>
        </div>
      </form>
    </SpacedVarCard>
    <SpacedVarCard v-else>
      <p>{{ t("person_not_found", { defaultValue: "Person not found" }) }}</p>
      <RouterLink to="/notifications">{{
        t("back_to_inbox", { defaultValue: "Back to inbox" })
      }}</RouterLink>
    </SpacedVarCard>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type {
  GetPersonDetailsResponse,
  GetSiteResponse,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import MarkdownEditor from "../components/MarkdownEditor.vue";

const { data } = useRouteData<
  GetPersonDetailsResponse & { site?: GetSiteResponse }
>();
const { t } = useLocalization();
const recipient = computed(() => data.value);
const content = ref("");
const busy = ref(false);
const sent = ref(false);
const error = ref("");

async function send() {
  const personId = recipient.value?.person_view.person.id;
  const message = content.value.trim();
  if (!personId || !message) return;
  busy.value = true;
  sent.value = false;
  error.value = "";
  try {
    const result = await lemmyApi.createPrivateMessage({
      recipient_id: personId,
      content: message,
    });
    if (result.state !== "success") throw requestError(result);
    content.value = "";
    sent.value = true;
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to send message." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.message-page {
  display: grid;
  gap: 1rem;
  max-width: 48rem;
  margin: 0 auto;
}
.page-header h1 {
  margin: 0.25rem 0 0;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
.message-form {
  display: grid;
  gap: 1rem;
}
.message-form label {
  display: grid;
  gap: 0.5rem;
}
.actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
.error {
  color: var(--color-danger);
  margin: 0;
}
.success {
  color: var(--color-success);
  margin: 0;
}
</style>
