<template>
  <div class="community-actions">
    <template v-if="currentUser">
      <var-button
        v-if="!community.community_actions?.follow_state"
        :disabled="busy"
        @click="toggleBlock"
      >
        {{ blocked ? t("unblock_community") : t("block_community") }}
      </var-button>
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
      <var-button type="danger" @click="removeOpen = !removeOpen">{{
        removed ? t("restore") : t("remove")
      }}</var-button>
      <form
        v-if="removeOpen"
        class="action-form"
        @submit.prevent="removeCommunity"
      >
        <var-input
          v-model="removeReason"
          :aria-label="t('reason')"
          :label="t('reason')"
        />
        <var-button
          type="danger"
          native-type="submit"
          :disabled="busy || !removeReason.trim()"
          >{{ removed ? t("restore") : t("remove") }}</var-button
        >
        <var-button native-type="button" @click="removeOpen = false">{{
          t("cancel")
        }}</var-button>
      </form>
      <template v-if="isOwned">
        <var-button
          type="danger"
          :aria-label="
            t('purge_community', { defaultValue: 'Purge community' })
          "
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
      <template v-if="isNonOwned">
        <var-button type="danger" @click="banOpen = !banOpen">
          {{ t("ban_community", { defaultValue: "Ban community" }) }}
        </var-button>
        <form v-if="banOpen" class="action-form" @submit.prevent="banCommunity">
          <label
            >{{ t("reason", { defaultValue: "Reason" }) }}
            <var-input
              v-model="banReason"
              :aria-label="t('reason', { defaultValue: 'Reason' })"
            />
          </label>
          <var-button
            type="danger"
            native-type="submit"
            :disabled="busy || !banReason.trim()"
          >
            {{ t("ban_community", { defaultValue: "Ban community" }) }}
          </var-button>
          <var-button native-type="button" @click="banOpen = false">{{
            t("cancel", { defaultValue: "Cancel" })
          }}</var-button>
        </form>
      </template>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { CommunityView } from "lemmy-js-client";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import NotificationSettings from "./NotificationSettings.vue";
import { currentUser } from "../services/session";
import { lemmyApi, requestError } from "../services/api";
import { confirmWithVarlet } from "../services/confirmation";
import { refreshUnreadCounts } from "../services/unread";
import {
  communityOriginLocalSiteId,
  setCommunityBan,
} from "../services/adminCommunities";

const props = defineProps<{ community: CommunityView; localSiteId?: number }>();
const emit = defineEmits<{ updated: [community: CommunityView] }>();
const { t } = useLocalization();
const router = useRouter();
const isAdmin = computed(
  () => currentUser.value?.local_user_view.local_user.admin === true,
);
const originSiteId = computed(() =>
  communityOriginLocalSiteId(props.community.community),
);
const isOwned = computed(
  () =>
    props.localSiteId !== undefined &&
    originSiteId.value !== undefined &&
    originSiteId.value === props.localSiteId,
);
const isNonOwned = computed(() => {
  if (props.localSiteId === undefined) return false;
  if (originSiteId.value !== undefined)
    return originSiteId.value !== props.localSiteId;
  return props.community.community.local === false;
});
const reportOpen = ref(false);
const purgeOpen = ref(false);
const removeOpen = ref(false);
const banOpen = ref(false);
const removeReason = ref("");
const removed = ref(props.community.community.removed);
const blocked = ref(Boolean(props.community.community_actions?.blocked_at));
watch(
  () => props.community,
  value => {
    blocked.value = Boolean(value.community_actions?.blocked_at);
    removed.value = value.community.removed;
  },
);
const reportReason = ref("");
const purgeReason = ref("");
const banReason = ref("");
const busy = ref(false);
const error = ref("");
const notice = ref("");

async function toggleBlock() {
  if (!currentUser.value || props.community.community_actions?.follow_state)
    return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.blockCommunity({
      community_id: props.community.community.id,
      block: !blocked.value,
    });
    if (result.state !== "success") throw requestError(result);
    blocked.value = Boolean(
      result.data.community_view.community_actions?.blocked_at,
    );
    emit("updated", result.data.community_view);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("action_failed");
  } finally {
    busy.value = false;
  }
}

async function removeCommunity() {
  if (!isAdmin.value || !removeReason.value.trim()) return;
  busy.value = true;
  error.value = "";
  try {
    const result = await lemmyApi.removeCommunity({
      community_id: props.community.community.id,
      removed: !removed.value,
      reason: removeReason.value.trim(),
    });
    if (result.state !== "success") throw requestError(result);
    removed.value = result.data.community_view.community.removed;
    emit("updated", result.data.community_view);
    removeOpen.value = false;
    removeReason.value = "";
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("action_failed");
  } finally {
    busy.value = false;
  }
}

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
    void refreshUnreadCounts().catch(() => undefined);
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : "Unable to report community.";
  } finally {
    busy.value = false;
  }
}

async function purge() {
  if (!isAdmin.value || !isOwned.value || !purgeReason.value.trim()) return;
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

async function banCommunity() {
  const reason = banReason.value.trim();
  if (!isAdmin.value || !isNonOwned.value || !reason) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await setCommunityBan({
      community_id: props.community.community.id,
      banned: true,
      reason,
    });
    banOpen.value = false;
    banReason.value = "";
    await router.replace({
      path: "/admin",
      query: { tab: "communities", view: "banned" },
    });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to ban community." });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.community-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}
.action-form {
  display: grid;
  gap: 0.75rem;
  flex-basis: 100%;
  min-width: min(100%, 16rem);
}
.action-form {
  padding: 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
}
.action-form label {
  display: grid;
  gap: 0.4rem;
}
</style>
