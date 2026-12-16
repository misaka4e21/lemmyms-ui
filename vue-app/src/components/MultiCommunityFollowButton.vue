<template>
  <div class="follow-control">
    <var-button type="primary" :disabled="busy" @click="toggle">{{
      label
    }}</var-button>
    <span v-if="error" class="error" role="status">{{ error }}</span>
    <RemoteFollowDialog
      v-model="remoteFollowOpen"
      :ap-id="multiCommunity.multi.ap_id"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { MultiCommunityView } from "lemmy-js-client";
import { useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { reloadCurrentRoute } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { currentUser } from "../services/session";
import RemoteFollowDialog from "./RemoteFollowDialog.vue";

const props = defineProps<{ multiCommunity: MultiCommunityView }>();
const { t } = useLocalization();
const router = useRouter();
const state = ref(props.multiCommunity.follow_state);
const busy = ref(false);
const error = ref("");
const remoteFollowOpen = ref(false);
watch(
  () => props.multiCommunity.follow_state,
  value => {
    state.value = value;
  },
);
const label = computed(() =>
  state.value === "accepted"
    ? t("unsubscribe")
    : state.value === "pending" || state.value === "approval_required"
      ? t("pending", { defaultValue: "Pending" })
      : t("subscribe"),
);

async function toggle() {
  if (busy.value) return;
  if (!currentUser.value) {
    remoteFollowOpen.value = true;
    return;
  }
  busy.value = true;
  error.value = "";
  try {
    const response = await lemmyApi.followMultiCommunity({
      multi_community_id: props.multiCommunity.multi.id,
      follow: state.value !== "accepted",
    });
    if (response.state !== "success") throw requestError(response);
    state.value = response.data.multi_community_view.follow_state;
    void reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update the subscription.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.follow-control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.error {
  color: var(--color-danger, #b00020);
}
</style>
