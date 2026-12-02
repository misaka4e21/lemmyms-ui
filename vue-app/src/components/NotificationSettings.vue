<template>
  <div class="notification-settings">
    <label>
      {{ t("notifications", { defaultValue: "Notifications" }) }}
      <select
        :aria-label="t('notifications', { defaultValue: 'Notifications' })"
        :value="mode"
        :disabled="busy"
        @change="changeMode"
      >
        <option v-for="option in options" :key="option" :value="option">
          {{
            t(`notification_mode_${option}`, {
              defaultValue: optionLabel(option),
            })
          }}
        </option>
      </select>
    </label>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type {
  CommunityNotificationsMode,
  PostNotificationsMode,
} from "lemmy-js-client";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";

const props = defineProps<{
  kind: "community" | "post";
  id: number;
  initialMode?: CommunityNotificationsMode | PostNotificationsMode;
}>();
const { t } = useLocalization();
const mode = ref(props.initialMode ?? defaultMode());
const busy = ref(false);
const error = ref("");
const notice = ref("");
const options =
  props.kind === "community"
    ? ["all_posts_and_comments", "all_posts", "replies_and_mentions", "mute"]
    : ["all_comments", "replies_and_mentions", "mute"];
watch(
  () => props.initialMode,
  value => {
    if (value) mode.value = value;
  },
);
function defaultMode() {
  return props.kind === "community"
    ? "all_posts_and_comments"
    : "replies_and_mentions";
}
function optionLabel(value: string) {
  return value.replaceAll("_", " ");
}
async function changeMode(event: Event) {
  const next = (event.target as HTMLSelectElement).value as
    CommunityNotificationsMode | PostNotificationsMode;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const result =
      props.kind === "community"
        ? await lemmyApi.editCommunityNotifications({
            community_id: props.id,
            mode: next as CommunityNotificationsMode,
          })
        : await lemmyApi.editPostNotifications({
            post_id: props.id,
            mode: next as PostNotificationsMode,
          });
    if (result.state !== "success") throw requestError(result);
    mode.value = next;
    notice.value = t("notifications_updated", {
      defaultValue: "Notification settings updated.",
    });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update notification settings.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.notification-settings label {
  display: grid;
  gap: 0.35rem;
}
.notification-settings select {
  min-width: 12rem;
  padding: 0.45rem 0.6rem;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-outline, #888);
  border-radius: 0.35rem;
}
.notification-settings p {
  margin: 0.25rem 0 0;
}
.notification-settings [role="alert"] {
  color: var(--color-danger, #b00020);
}
</style>
