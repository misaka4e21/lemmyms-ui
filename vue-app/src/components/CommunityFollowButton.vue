<template>
  <div class="follow-control">
    <var-button
      type="primary"
      :disabled="busy || joiningClosed"
      @click="toggle"
      >{{ label }}</var-button
    >
    <span v-if="error" class="error" role="status">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { CommunityView } from "lemmy-js-client";
import { useRoute, useRouter } from "vue-router";
import { useLocalization } from "../composables/useLocalization";
import { lemmyApi, requestError } from "../services/api";
import { communityPolicy } from "../services/communityPolicy";
import { validateSession } from "../services/session";

const props = defineProps<{ community: CommunityView }>();
const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const state = ref(props.community.community_actions?.follow_state);
const policy = computed(() => communityPolicy(props.community.community));
const activeMembership = computed(() =>
  ["accepted", "pending", "approval_required"].includes(state.value ?? ""),
);
const joiningClosed = computed(
  () => policy.value.join_policy === "closed" && !activeMembership.value,
);
const busy = ref(false);
const error = ref("");
watch(
  () => props.community.community_actions?.follow_state,
  value => {
    state.value = value;
  },
);
const label = computed(() => {
  if (state.value === "accepted") return t("unsubscribe");
  if (state.value === "pending" || state.value === "approval_required")
    return t("pending", { defaultValue: "Pending" });
  if (joiningClosed.value) return t("community_join_closed");
  return t("subscribe");
});

async function toggle() {
  if (busy.value || joiningClosed.value) return;
  busy.value = true;
  error.value = "";
  try {
    if (!(await validateSession())) {
      await router.push({ name: "login", query: { prev: route.fullPath } });
      return;
    }
    const response = await lemmyApi.followCommunity({
      community_id: props.community.community.id,
      follow: state.value !== "accepted",
    });
    if (response.state !== "success") throw requestError(response);
    state.value = response.data.community_view.community_actions?.follow_state;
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
