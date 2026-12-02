<template>
  <div class="community-actions">
    <template v-if="currentUser">
      <NotificationSettings
        kind="community"
        :id="community.community.id"
        :initial-mode="community.community_actions?.notifications"
      />
      <var-button
        :aria-label="
          t('report_community', { defaultValue: 'Report community' })
        "
        @click="reportOpen = !reportOpen"
      >
        {{ t("report_community", { defaultValue: "Report community" }) }}
      </var-button>
      <form v-if="reportOpen" class="action-form" @submit.prevent="report">
        <label
          >{{ t("reason", { defaultValue: "Reason" }) }}
          <var-input
            v-model="reportReason"
            :aria-label="t('reason', { defaultValue: 'Reason' })"
          />
        </label>
        <var-button
          type="primary"
          native-type="submit"
          :disabled="busy || !reportReason.trim()"
        >
          {{ t("create_report", { defaultValue: "Submit report" }) }}
        </var-button>
        <var-button @click="reportOpen = false">{{
          t("cancel", { defaultValue: "Cancel" })
        }}</var-button>
      </form>
    </template>
    <template v-if="isAdmin">
      <var-button
        type="danger"
        :aria-label="t('purge_community', { defaultValue: 'Purge community' })"
        @click="purgeOpen = !purgeOpen"
      >
        {{ t("purge_community", { defaultValue: "Purge community" }) }}
      </var-button>
      <form v-if="purgeOpen" class="action-form" @submit.prevent="purge">
        <label
          >{{ t("reason", { defaultValue: "Reason" }) }}
          <var-input
            v-model="purgeReason"
            :aria-label="
              t('community_purge_reason', { defaultValue: 'Purge reason' })
            "
          />
        </label>
        <var-button
          type="danger"
          native-type="submit"
          :disabled="busy || !purgeReason.trim()"
        >
          {{ t("purge", { defaultValue: "Purge" }) }}
        </var-button>
        <var-button @click="purgeOpen = false">{{
          t("cancel", { defaultValue: "Cancel" })
        }}</var-button>
      </form>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { CommunityView } from "lemmy-js-client";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import NotificationSettings from "./NotificationSettings.vue";
import { currentUser } from "../services/session";
import { lemmyApi, requestError } from "../services/api";
import { confirmWithVarlet } from "../services/confirmation";

const props = defineProps<{ community: CommunityView }>();
const { t } = useLocalization();
const router = useRouter();
const isAdmin = computed(
  () => currentUser.value?.local_user_view.local_user.admin === true,
);
const reportOpen = ref(false);
const purgeOpen = ref(false);
const reportReason = ref("");
const purgeReason = ref("");
const busy = ref(false);
const error = ref("");
const notice = ref("");

async function report() {
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.createCommunityReport({
      community_id: props.community.community.id,
      reason: reportReason.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    reportOpen.value = false;
    reportReason.value = "";
    notice.value = t("report_created", {
      defaultValue: "Community report submitted.",
    });
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to report community.";
  } finally {
    busy.value = false;
  }
}

async function purge() {
  if (!isAdmin.value || !purgeReason.value.trim()) return;
  const confirmed = await confirmWithVarlet(
    t("purge_community_are_you_sure", {
      defaultValue: `Permanently purge ${props.community.community.name} and its content?`,
    }),
    t("purge", { defaultValue: "Purge" }),
    t("cancel", { defaultValue: "Cancel" }),
  );
  if (!confirmed) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result = await lemmyApi.purgeCommunity({
      community_id: props.community.community.id,
      reason: purgeReason.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    notice.value = t("community_purged", { defaultValue: "Community purged." });
    await router.replace("/");
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to purge community.";
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.community-actions,
.action-form {
  display: grid;
  gap: 0.75rem;
}
.action-form {
  padding: 0.75rem;
  border: 1px solid var(--color-outline, #8884);
  border-radius: 0.5rem;
}
.action-form label {
  display: grid;
  gap: 0.4rem;
}
</style>
