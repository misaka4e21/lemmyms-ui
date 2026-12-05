<template>
  <section class="page-stack" aria-labelledby="page-title">
    <header class="page-header">
      <p class="eyebrow">{{ t("community") }}</p>
      <h1 id="page-title" tabindex="-1">{{ t("community_invitations") }}</h1>
      <p class="intro">{{ t("community_invitations_description") }}</p>
    </header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
    <SpacedVarCard v-if="!invitations.length">
      <p>{{ t("community_invitations_empty") }}</p>
    </SpacedVarCard>
    <ul v-else class="invitation-list">
      <li
        v-for="invitation in invitations"
        :key="invitation.id"
        class="invitation-item"
      >
        <div class="invitation-details">
          <strong>{{ invitation.communityName }}</strong>
          <span>{{
            invitation.issuerName || t("community_invitation_remote_issuer")
          }}</span>
          <time :datetime="invitation.published_at">{{
            formatDateTime(invitation.published_at)
          }}</time>
        </div>
        <div class="actions">
          <var-button
            type="primary"
            :disabled="busyId === invitation.id"
            @click="respond(invitation, true)"
            >{{ t("community_invitation_accept") }}</var-button
          >
          <var-button
            :disabled="busyId === invitation.id"
            @click="respond(invitation, false)"
            >{{ t("community_invitation_decline") }}</var-button
          >
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import {
  respondCommunityInvitation,
  type CommunityInvitationItem,
} from "../services/communityInvitations";
import { refreshUnreadCounts } from "../services/unread";

const { data } = useRouteData<{ invitations: CommunityInvitationItem[] }>();
const { t, formatDateTime } = useLocalization();
const invitations = ref<CommunityInvitationItem[]>([]);
const busyId = ref<number>();
const error = ref("");
const notice = ref("");

watch(
  () => data.value?.invitations,
  value => {
    invitations.value = [...(value ?? [])];
  },
  { immediate: true },
);

async function respond(
  invitation: CommunityInvitationItem,
  accept: boolean,
) {
  busyId.value = invitation.id;
  error.value = "";
  notice.value = "";
  try {
    await respondCommunityInvitation({
      invitation_id: invitation.id,
      accept,
    });
    invitations.value = invitations.value.filter(
      item => item.id !== invitation.id,
    );
    await refreshUnreadCounts().catch(() => undefined);
    notice.value = t(
      accept ? "community_invitation_accepted" : "community_invitation_declined",
    );
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("community_invitation_failed");
  } finally {
    busyId.value = undefined;
  }
}
</script>

<style scoped>
.page-stack {
  display: grid;
  gap: 1rem;
  max-width: 56rem;
  margin: 0 auto;
}
.page-header h1 {
  margin: 0.25rem 0;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
.intro {
  margin: 0;
  color: var(--color-on-surface-variant);
}
.invitation-list {
  display: grid;
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}
.invitation-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0;
  border-top: 1px solid var(--color-outline);
}
.invitation-details {
  display: grid;
  gap: 0.2rem;
}
.invitation-details span,
.invitation-details time {
  color: var(--color-on-surface-variant);
  font-size: 0.875rem;
}
.actions {
  display: flex;
  gap: 0.5rem;
}
.error {
  color: var(--color-danger, #b00020);
}
.success {
  color: var(--color-success, #1b5e20);
}
</style>
