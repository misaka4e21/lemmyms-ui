<template>
  <SpacedVarCard class="invite-member-card">
    <template #title>{{ t("community_invite_member") }}</template>
    <p class="hint">{{ t("community_invite_description") }}</p>
    <form class="invite-member-form" @submit.prevent="submit">
      <LocalizedTextField
        v-model="username"
        label-key="community_invite_username"
        autocomplete="off"
      />
      <label class="check">
        <var-checkbox v-model="direct" />
        {{ t("community_invitation_direct_add") }}
      </label>
      <LocalizedButton
        native-type="submit"
        :disabled="busy || !username.trim()"
        :label-key="busy ? 'loading' : 'community_invite_submit'"
      />
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import LocalizedButton from "./LocalizedButton.vue";
import LocalizedTextField from "./LocalizedTextField.vue";
import SpacedVarCard from "./SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { reloadCurrentRoute } from "../router";
import {
  inviteCommunityMember,
  resolvePersonByUsername,
} from "../services/communityInvitations";

const props = defineProps<{ communityId: number }>();
const { t } = useLocalization();
const router = useRouter();
const username = ref("");
const direct = ref(false);
const busy = ref(false);
const error = ref("");
const notice = ref("");

async function submit() {
  if (busy.value || !username.value.trim()) return;
  busy.value = true;
  error.value = "";
  notice.value = "";
  try {
    const person = await resolvePersonByUsername(username.value);
    const result = await inviteCommunityMember({
      community_id: props.communityId,
      person_id: person.id,
      add_directly: direct.value,
    });
    notice.value = t(
      result.added ? "community_member_added" : "community_invitation_sent",
    );
    username.value = "";
    direct.value = false;
    await reloadCurrentRoute(router);
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : t("community_invitation_failed");
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.invite-member-card {
  --card-padding: var(--space-4);
}
.invite-member-form {
  display: grid;
  gap: 0.75rem;
}
.hint {
  margin: 0;
  color: var(--color-on-surface-variant);
}
.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.error {
  color: var(--color-danger, #b00020);
}
.success {
  color: var(--color-success, #1b5e20);
}
</style>
